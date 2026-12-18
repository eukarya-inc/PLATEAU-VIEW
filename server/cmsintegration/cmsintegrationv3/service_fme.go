package cmsintegrationv3

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"maps"
	"net/http"
	"slices"
	"sort"
	"strings"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/cmsintegration/cmsintegrationcommon"
	"github.com/eukarya-inc/PLATEAU-VIEW/server/plateaucms"
	"github.com/k0kubun/pp/v3"
	"github.com/oklog/ulid/v2"
	"github.com/reearth/reearth-cms-api/go/cmswebhook"
	"github.com/reearth/reearthx/log"
	"github.com/samber/lo"
	"github.com/spkg/bom"
)

const plateauSpecMinMajorVersionObjectListsNeeded = 4
const flowTestModel = "flow"

var generateID = func() string {
	return strings.ToLower(ulid.Make().String())
}

func sendRequestToFME(ctx context.Context, s *Services, conf *Config, w *cmswebhook.Payload) error {
	ctx = log.WithPrefixMessage(ctx, "fme: ")

	// if event type is "item.create" and payload is metadata, skip it
	if w.Type == cmswebhook.EventItemCreate && (w.ItemData.Item.OriginalItemID != nil || w.ItemData.Item.IsMetadata) {
		log.Infofc(ctx, "skip: metadata item creation event")
		return nil
	}

	log.Debugfc(ctx, "getting main item with metadata")
	mainItem, err := s.GetMainItemWithMetadata(ctx, w.ItemData.Item)
	if err != nil {
		log.Errorfc(ctx, "failed to get main item with metadata: %v", err)
		return err
	}
	log.Infofc(ctx, "main item: id=%s", mainItem.ID)

	// feature item
	item := cmsintegrationcommon.FeatureItemFrom(mainItem)

	featureTypeCode := strings.TrimPrefix(w.ItemData.Model.Key, cmsintegrationcommon.ModelPrefix)
	if featureTypeCode == flowTestModel {
		log.Infofc(ctx, "skip: model is flow test model: %s", featureTypeCode)
		return nil
	}
	if ft := item.FeatureTypeCode(); ft != "" {
		featureTypeCode = ft
		log.Debugfc(ctx, "feature type is overridden: %s", ft)
	}

	// feature types
	featureTypes, err := s.PCMS.PlateauFeatureTypes(ctx)
	if err != nil {
		log.Errorfc(ctx, "failed to get feature types: %v", err)
		return nil
	}

	// For derived feature types (e.g., bldg2), use the base feature type (bldg) from plateau-features
	featureTypeCodes := featureTypes.Codes()
	baseFeatureTypeCode := cmsintegrationcommon.ExtractBaseFeatureType(featureTypeCode)
	featureType, ok := lo.Find(featureTypes, func(ft plateaucms.PlateauFeatureType) bool {
		return ft.Code == featureTypeCode || ft.Code == baseFeatureTypeCode
	})
	if !ok {
		log.Infofc(ctx, "skip: invalid feature type: %s (base=%s), available=%v", featureTypeCode, baseFeatureTypeCode, featureTypeCodes)
		return nil
	}

	log.Debugfc(ctx, "featureType: %s", pp.Sprint(featureType))
	if !featureType.QC && !featureType.Conv {
		log.Infofc(ctx, "skip: feature type does not support qc or convert: code=%s, qc=%v, conv=%v", featureType.Code, featureType.QC, featureType.Conv)
		return nil
	}

	skipQC, skipConv := item.IsQCAndConvSkipped()
	if skipQC && skipConv {
		log.Infofc(ctx, "skip: qc and convert are skipped by item setting")
		return nil
	}

	if item.CityGML == "" || item.City == "" {
		log.Infofc(ctx, "skip: no city or no citygml: city=%s, citygml=%s", item.City, item.CityGML)
		return nil
	}

	ty := fmeTypeQcConv
	if !featureType.QC || skipQC {
		ty = fmeTypeConv
	} else if !featureType.Conv || skipConv {
		ty = fmeTypeQC
	}

	log.Infofc(ctx, "processing: item=%s, featureType=%s, type=%s", mainItem.ID, featureTypeCode, ty)
	log.Debugfc(ctx, "raw item: %s", pp.Sprint(mainItem))
	log.Debugfc(ctx, "item: %s", pp.Sprint(item))

	// get CityGML asset
	log.Debugfc(ctx, "getting citygml asset: %s", item.CityGML)
	cityGMLAsset, err := s.CMS.Asset(ctx, item.CityGML)
	if err != nil {
		log.Errorfc(ctx, "failed to get citygml asset: id=%s, err=%v", item.CityGML, err)
		_ = failToConvert(ctx, s, mainItem.ID, ty, "CityGMLが見つかりません。")
		return fmt.Errorf("failed to get citygml asset: %w", err)
	}
	log.Debugfc(ctx, "citygml asset url: %s", cityGMLAsset.URL)

	// get city item
	log.Debugfc(ctx, "getting city item: %s", item.City)
	cityItemRaw, err := s.CMS.GetItem(ctx, item.City, true)
	if err != nil {
		log.Errorfc(ctx, "failed to get city item: id=%s, err=%v", item.City, err)
		_ = failToConvert(ctx, s, mainItem.ID, ty, "都市アイテムが見つかりません。")
		return fmt.Errorf("failed to get city item: %w", err)
	}

	cityItem := cmsintegrationcommon.CityItemFrom(cityItemRaw, featureTypeCodes)

	// get FME URL - prioritize item spec over city spec
	specVersion := item.SpecMajorVersionInt()
	if specVersion == 0 {
		specVersion = cityItem.SpecMajorVersionInt()
	}
	log.Debugfc(ctx, "specVersion: item=%d, city=%d, final=%d", item.SpecMajorVersionInt(), cityItem.SpecMajorVersionInt(), specVersion)

	// get plateau specs and check FME enablement
	specs, err := s.PCMS.PlateauSpecs(ctx)
	if err != nil {
		log.Errorfc(ctx, "failed to get plateau specs: %v", err)
		return nil
	}

	spec := plateaucms.PlateauSpecList(specs).FindByVersion(specVersion)
	if spec == nil && specVersion > 0 {
		log.Errorfc(ctx, "spec not found for version: specVersion=%d", specVersion)
		_ = failToConvert(ctx, s, mainItem.ID, ty, "PLATEAU仕様 第%d版の設定が見つかりません。", specVersion)
		return fmt.Errorf("spec not found for version: %d", specVersion)
	}

	// check effective converter (with override priority)
	specConverter := ""
	if spec != nil {
		specConverter = spec.Converter
	}
	effectiveConverter := cmsintegrationcommon.GetEffectiveConverter(item, cityItem, specConverter)
	log.Debugfc(ctx, "effective converter: %s (item=%s, city=%s, spec=%s)", effectiveConverter, item.Converter, cityItem.Converter, specConverter)

	// check if FME is enabled
	if !plateaucms.IsFMEEnabledConverter(effectiveConverter) {
		log.Infofc(ctx, "skip: fme is disabled (converter=%s)", effectiveConverter)
		return nil
	}

	// In fme_flow mode, check if this feature type should use Flow instead
	if spec != nil && effectiveConverter == plateaucms.ConverterFMEFlow {
		if spec.ShouldUseFlow(featureType.Code) {
			log.Infofc(ctx, "skip: feature type %s should use flow instead of fme (converter=%s)",
				featureType.Code, effectiveConverter)
			return nil
		}
	}

	// update convertion status (after routing check to avoid corrupting status for Flow-handled types)
	err = s.UpdateFeatureItemStatus(ctx, mainItem.ID, ty, cmsintegrationcommon.ConvertionStatusRunning)
	if err != nil {
		log.Errorfc(ctx, "failed to update item status: %v", err)
		return fmt.Errorf("failed to update item: %w", err)
	}

	// validate city item
	if cityItem.CodeLists == nil {
		_ = failToConvert(ctx, s, mainItem.ID, ty, "コードリストが都市アイテムに登録されていないため品質検査・変換を開始できません。")
		return fmt.Errorf("city item has no codelist")
	}

	if !skipQC && cityItem.ObjectLists == nil && cityItem.SpecMajorVersionInt() >= plateauSpecMinMajorVersionObjectListsNeeded {
		_ = failToConvert(ctx, s, mainItem.ID, ty, "オブジェクトリストが都市アイテムに登録されていないため品質検査を開始できません。")
		return fmt.Errorf("city item has no objectlists")
	}

	// get objectLists asset
	var objectListsAssetURL string
	if cityItem.ObjectLists != nil {
		objectListsAssetURL = cityItem.ObjectLists.URL
	}

	// get schemas asset (feature item overrides city item)
	var schemasAssetURL string
	if item.Schemas != nil {
		schemasAssetURL = item.Schemas.URL
	} else if cityItem.Schemas != nil {
		schemasAssetURL = cityItem.Schemas.URL
	}

	fmeURL := s.GetFMEURL(ctx, specVersion)
	log.Debugfc(ctx, "fme url: %s (specVersion=%d)", fmeURL, specVersion)
	fme := s.GetFME(fmeURL)
	if fme == nil {
		log.Errorfc(ctx, "fme url is not set: specVersion=%d", specVersion)
		if specVersion == 0 {
			_ = failToConvert(ctx, s, mainItem.ID, ty, "PLATEAU仕様バージョンが設定されていません。アイテムまたは都市アイテムの仕様バージョンを設定してください。")
		} else {
			_ = failToConvert(ctx, s, mainItem.ID, ty, "PLATEAU仕様 第%d版のFME URLが設定されていません。システムプロジェクトのplateau-specモデルでfme_urlを設定してください。", specVersion)
		}
		return fmt.Errorf("fme url is not set")
	}

	// request to fme
	fmeReqURL := resultURL(conf)
	log.Infofc(ctx, "requesting to fme: target=%s, resultURL=%s, type=%s", cityGMLAsset.URL, fmeReqURL, ty)
	err = fme.Request(ctx, fmeRequest{
		ID: fmeID{
			ItemID:      mainItem.ID,
			ProjectID:   w.ProjectID(),
			FeatureType: featureTypeCode,
			Type:        string(ty),
		}.String(conf.Secret),
		Target:      cityGMLAsset.URL,
		PRCS:        cityItem.PRCS.EPSGCode(),
		Codelists:   cityItem.CodeLists.URL,
		Schemas:     schemasAssetURL,
		ObjectLists: objectListsAssetURL,
		ResultURL:   fmeReqURL,
		Type:        ty,
	})
	if err != nil {
		log.Errorfc(ctx, "failed to request to fme: %v", err)
		_ = failToConvert(ctx, s, mainItem.ID, ty, "FMEへのリクエストに失敗しました。%v", err)
		return fmt.Errorf("failed to request to fme: %w", err)
	}

	// post a comment to the item
	err = s.CMS.CommentToItem(ctx, mainItem.ID, fmt.Sprintf("%sを開始しました。", ty.Title()))
	if err != nil {
		log.Errorfc(ctx, "failed to add comment: %v", err)
		return fmt.Errorf("failed to add comment: %w", err)
	}

	log.Infofc(ctx, "success: item=%s, featureType=%s, type=%s", mainItem.ID, featureTypeCode, ty)
	return nil
}

func receiveResultFromFME(ctx context.Context, s *Services, conf *Config, f fmeResult) error {
	ctx = log.WithPrefixMessage(ctx, "receiveResultFromFME: ")
	id := f.ParseID(conf.Secret)
	if id.ItemID == "" {
		return fmt.Errorf("invalid id: %s", f.ID)
	}

	log.Infofc(ctx, "itemID=%s featureType=%s type=%s", id.ItemID, id.FeatureType, id.Type)

	logmsg := f.Message
	if f.LogURL != "" {
		if logmsg != "" {
			logmsg += " "
		}
		logmsg += "ログ： " + f.LogURL
	}

	// notify
	if f.Type == "notify" {
		log.Debugfc(ctx, "notify: %s", logmsg)

		if err := s.CMS.CommentToItem(ctx, id.ItemID, logmsg); err != nil {
			return fmt.Errorf("failed to comment: %w", err)
		}

		// upload qc result
		if f.Results != nil {
			if qcResult, ok := f.Results["_qc_result"]; ok {
				if qcResultStr, ok := qcResult.(string); ok {
					log.Debugfc(ctx, "upload qc result: %s", qcResultStr)
					var err error
					qcResultAsset, err := s.UploadAsset(ctx, id.ProjectID, qcResultStr)
					if err != nil {
						return fmt.Errorf("failed to upload qc result: %w", err)
					}

					fi := &cmsintegrationcommon.FeatureItem{
						QCStatus: cmsintegrationcommon.TagFrom(cmsintegrationcommon.ConvertionStatusSuccess),
						QCResult: qcResultAsset,
					}
					// QC完了 → Conv開始: qc_convの場合、FME側でConvが始まるのでconv_statusを実行中にする
					if fmeRequestType(id.Type) == fmeTypeQcConv {
						fi.ConvertionStatus = cmsintegrationcommon.TagFrom(cmsintegrationcommon.ConvertionStatusRunning)
					}
					item := fi.CMSItem()

					_, err = s.CMS.UpdateItem(ctx, id.ItemID, item.Fields, item.MetadataFields)
					if err != nil {
						j1, _ := json.Marshal(item.Fields)
						j2, _ := json.Marshal(item.MetadataFields)
						log.Debugfc(ctx, "item update for %s: %s, %s", id.ItemID, j1, j2)
						log.Errorfc(ctx, "failed to update item: %v", err)
						return fmt.Errorf("failed to update item: %w", err)
					}
				}
			}
		}

		return nil
	}

	// handle error
	if f.Status == "error" {
		log.Warnfc(ctx, "failed to convert: %v", f.LogURL)
		if err := failToConvert(ctx, s, id.ItemID, fmeRequestType(id.Type), "%sに失敗しました。%s", fmeRequestType(id.Type).Title(), logmsg); err != nil {
			return fmt.Errorf("failed to record conversion failure: %w", err)
		}
		return nil
	}

	ty := fmeRequestType(id.Type)

	// feature types
	featureTypes, err := s.PCMS.PlateauFeatureTypes(ctx)
	if err != nil {
		log.Errorfc(ctx, "failed to get feature types: %v", err)
		return abortResult(ctx, s, id.ItemID, ty, fmt.Errorf("failed to get feature types: %w", err))
	}

	// For derived feature types (e.g., bldg2), use the base feature type (bldg) from plateau-features
	baseFeatureType := cmsintegrationcommon.ExtractBaseFeatureType(id.FeatureType)
	featureType, ok := lo.Find(featureTypes, func(ft plateaucms.PlateauFeatureType) bool {
		return ft.Code == id.FeatureType || ft.Code == baseFeatureType
	})
	if !ok {
		log.Debugfc(ctx, "invalid feature type: %s (base=%s)", id.FeatureType, baseFeatureType)
		return nil
	}

	log.Debugfc(ctx, "featureType: %s", pp.Sprint(featureType))

	// get an item
	item, err := s.CMS.GetItem(ctx, id.ItemID, false)
	if err != nil {
		log.Errorfc(ctx, "failed to get item: %v", err)
		return fmt.Errorf("failed to get item: %w", err)
	}

	baseFeatureItem := cmsintegrationcommon.FeatureItemFrom(item)

	// get url from the result
	assets := f.GetResultURLs(id.FeatureType)

	// check if conversion results are empty (for conv or qc_conv type)
	if len(assets.Data) == 0 && (ty == fmeTypeConv || ty == fmeTypeQcConv) {
		log.Warnfc(ctx, "no assets found in FME result: results=%v", f.Results)
		resultsJSON, _ := json.Marshal(f.Results)
		_ = failToConvert(ctx, s, id.ItemID, ty, "FMEからの変換結果が取得できませんでした。FME側の問題の可能性があります。\nFMEからの結果: %s", string(resultsJSON))
		return nil
	}

	// upload assets
	log.Infofc(ctx, "upload assets: %v", assets.Data)
	var dataAssets []string
	dataAssetMap := map[string][]string{}
	dataAssetURLs := map[string]string{}
	if len(assets.DataMap) > 0 {
		dataAssets = make([]string, 0, len(assets.DataMap))
		for _, key := range assets.Keys {
			urls := assets.DataMap[key]
			for _, url := range urls {
				aid, err := s.UploadAsset(ctx, id.ProjectID, url)
				if err != nil {
					log.Errorfc(ctx, "failed to upload asset (%s): %v", url, err)
					return abortResult(ctx, s, id.ItemID, ty, fmt.Errorf("failed to upload asset (%s): %w", url, err))
				}
				dataAssets = append(dataAssets, aid)
				dataAssetMap[key] = append(dataAssetMap[key], aid)
				dataAssetURLs[aid] = url
			}
		}
	}
	sort.Strings(dataAssets)

	// read dic
	var dic string
	if assets.Dic != "" {
		var err error
		log.Debugfc(ctx, "read and upload dic: %s", assets.Dic)
		dic, err = readDic(ctx, assets.Dic)
		if err != nil {
			log.Errorfc(ctx, "failed to read dic: %v", err)
			return abortResult(ctx, s, id.ItemID, ty, fmt.Errorf("failed to read dic: %w", err))
		}
	}

	// upload maxlod
	var maxlodAssetID string
	if assets.MaxLOD != "" {
		// check existing maxlod file name contains _lodstat
		// check lodstat_status first, then fallback to maxlod_status
		alreadyHasLODStat := (baseFeatureItem.LODStatStatus != nil && baseFeatureItem.LODStatStatus.Name != "") ||
			(baseFeatureItem.MaxLODStatus != nil && baseFeatureItem.MaxLODStatus.Name != "")
		if !alreadyHasLODStat && baseFeatureItem.MaxLOD != "" {
			maxlodAsset, err := s.CMS.Asset(ctx, baseFeatureItem.MaxLOD)
			if err != nil {
				log.Errorfc(ctx, "failed to get maxlod asset: %v", err)
			} else if strings.Contains(maxlodAsset.Name, "_lodstat") {
				log.Debugfc(ctx, "skip uploading maxlod because existing maxlod file name contains _lodstat: %s", maxlodAsset.Name)
				alreadyHasLODStat = true
			}
		}

		// Do not upload maxlod if LODStatStatus is enabled.
		if alreadyHasLODStat {
			log.Debugfc(ctx, "skip uploading maxlod because lodstat is enabled: %s", assets.MaxLOD)
		} else {
			log.Debugfc(ctx, "upload maxlod: %s", assets.MaxLOD)
			var err error
			maxlodAssetID, err = s.UploadAsset(ctx, id.ProjectID, assets.MaxLOD)
			if err != nil {
				return fmt.Errorf("failed to upload maxlod: %w", err)
			}
		}
	}

	// upload qc result
	var qcResult string
	if assets.QCResult != "" {
		log.Debugfc(ctx, "upload qc result: %s", assets.QCResult)
		var err error
		qcResult, err = s.UploadAsset(ctx, id.ProjectID, assets.QCResult)
		if err != nil {
			return fmt.Errorf("failed to upload qc result: %w", err)
		}
	}

	// update item
	convStatus := cmsintegrationcommon.ConvertionStatus("")
	qcStatus := cmsintegrationcommon.ConvertionStatus("")

	if id.Type == string(fmeTypeConv) {
		convStatus = cmsintegrationcommon.ConvertionStatusSuccess
	} else if id.Type == string(fmeTypeQC) {
		qcStatus = cmsintegrationcommon.ConvertionStatusSuccess
	} else if id.Type == string(fmeTypeQcConv) {
		convStatus = cmsintegrationcommon.ConvertionStatusSuccess
		qcStatus = cmsintegrationcommon.ConvertionStatusSuccess
	}

	// items
	// The converted assets replace only the existing assets of the same CRS, so that the
	// JGD2011 and JGD2024 versions can be kept side by side.
	var data []string
	var items []cmsintegrationcommon.FeatureItemDatum
	if len(dataAssets) > 0 {
		names, err := convertedAssetNames(ctx, s, baseFeatureItem, dataAssetURLs)
		if err != nil {
			log.Errorfc(ctx, "failed to get asset names: %v", err)
			return fmt.Errorf("failed to get asset names: %w", err)
		}

		if cmsintegrationcommon.ConvertedAssetsGoToGroups(featureType.UseGroups, baseFeatureItem.Items) {
			log.Debugfc(ctx, "use groups")
			items, err = cmsintegrationcommon.MergeConvertedItems(baseFeatureItem.Items, dataAssetMap, assets.Keys, names, generateID)
		} else {
			data, err = cmsintegrationcommon.MergeConvertedAssets(baseFeatureItem.Data, dataAssets, names)
		}
		if err != nil {
			log.Errorfc(ctx, "failed to merge converted assets: %v", err)
			_ = failToConvert(ctx, s, id.ItemID, ty, "変換結果をアイテムに反映できませんでした。%v", err)
			return nil
		}
	}

	newitem := (&cmsintegrationcommon.FeatureItem{
		Data:             data,
		Items:            items,
		Dic:              dic,
		MaxLOD:           maxlodAssetID,
		ConvertionStatus: cmsintegrationcommon.TagFrom(convStatus),
		QCStatus:         cmsintegrationcommon.TagFrom(qcStatus),
		QCResult:         qcResult,
	}).CMSItem()
	cmsintegrationcommon.UseGroupFieldIDs(newitem.Fields, item)

	log.Debugfc(ctx, "update item: %s", pp.Sprint(newitem))

	newitem2, err := s.CMS.UpdateItem(ctx, id.ItemID, newitem.Fields, newitem.MetadataFields)
	if err != nil {
		j1, _ := json.Marshal(newitem.Fields)
		j2, _ := json.Marshal(newitem.MetadataFields)
		log.Debugfc(ctx, "item update for %s: %s, %s", id.ItemID, j1, j2)
		log.Errorfc(ctx, "failed to update item: %v", err)
		return fmt.Errorf("failed to update item: %w", err)
	}

	log.Debugfc(ctx, "updated item: %s", pp.Sprint(newitem2))

	// comment to the item
	err = s.CMS.CommentToItem(ctx, id.ItemID, fmt.Sprintf("%sが完了しました。%s", fmeRequestType(id.Type).Title(), logmsg))
	if err != nil {
		return fmt.Errorf("failed to add comment: %w", err)
	}

	log.Infofc(ctx, "receiveResultFromFME: success")
	return nil
}

func failToConvert(ctx context.Context, s *Services, itemID string, convType fmeRequestType, message string, args ...any) error {
	if err := s.UpdateFeatureItemStatus(ctx, itemID, convType, cmsintegrationcommon.ConvertionStatusError); err != nil {
		return fmt.Errorf("failed to update item: %w", err)
	}

	if err := s.CMS.CommentToItem(ctx, itemID, fmt.Sprintf(message, args...)); err != nil {
		return fmt.Errorf("failed to add comment: %w", err)
	}

	return nil
}

// abortResult marks the item as failed when a result can't be ingested, and
// returns cause so the callback answers 500. Returning nil here used to ack the
// result while the item sat at "running" forever with no comment saying why.
func abortResult(ctx context.Context, s *Services, itemID string, ty fmeRequestType, cause error) error {
	if err := failToConvert(ctx, s, itemID, ty, "%sの結果の取り込みに失敗しました。再実行してください。\n%v", ty.Title(), cause); err != nil {
		return errors.Join(cause, fmt.Errorf("failed to record failure: %w", err))
	}
	return cause
}

func readDic(ctx context.Context, u string) (string, error) {
	if u == "" {
		return "", nil
	}

	req, err := http.NewRequestWithContext(ctx, "GET", u, nil)
	if err != nil {
		return "", err
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		return "", err
	}
	defer func() {
		_ = res.Body.Close()
	}()
	if res.StatusCode != http.StatusOK {
		return "", fmt.Errorf("status code is %d", res.StatusCode)
	}
	s, err := io.ReadAll(bom.NewReader(res.Body))
	if err != nil {
		return "", err
	}
	return string(s), nil
}

// convertedAssetNames returns the names of the existing data assets of the item and the
// URLs of the converted assets, keyed by asset ID.
func convertedAssetNames(ctx context.Context, s *Services, item *cmsintegrationcommon.FeatureItem, converted map[string]string) (map[string]string, error) {
	ids := slices.Clone(item.Data)
	for _, d := range item.Items {
		ids = append(ids, d.Data...)
	}
	names, err := cmsintegrationcommon.AssetNames(ctx, s.CMS, ids)
	if err != nil {
		return nil, err
	}
	maps.Copy(names, converted)
	return names, nil
}
