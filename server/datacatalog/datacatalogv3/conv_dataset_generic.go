package datacatalogv3

import (
	"fmt"
	"strings"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/plateauapi"
	"github.com/samber/lo"
)

// genericJGD2024IDSuffix is at the end of the ID of the JGD2024 item of a datum.
const genericJGD2024IDSuffix = "_jgd2024"

func (i *GenericItem) toDatasets(area *areaContext, dts []plateauapi.DatasetType, year int, cmsinfo CMSInfo) (_ []plateauapi.Dataset, warning []string) {
	if area == nil {
		area = &areaContext{}
	}

	id := plateauapi.NewID(i.ID, plateauapi.TypeDataset)

	dt, _ := lo.Find(dts, func(dt plateauapi.DatasetType) bool {
		return dt.GetName() == i.Category
	})
	if dt == nil {
		warning = append(warning, fmt.Sprintf("generic %s: dataset type not found: %s", i.ID, i.Category))
		return
	}

	var items []*plateauapi.GenericDatasetItem
	for ind, datum := range i.Items {
		url := firstNonEmptyValue(datum.DataURL, datum.Data)
		urlJGD2024 := firstNonEmptyValue(datum.DataURLJGD2024, datum.DataJGD2024)
		if url == "" && urlJGD2024 == "" {
			warning = append(warning, fmt.Sprintf("generic %s[%d]: invalid url: %s", i.ID, ind, url))
			continue
		}

		var inds string
		if len(i.Items) > 1 {
			inds = fmt.Sprintf(" %d", ind+1)
		}
		name := firstNonEmptyValue(datum.Name, fmt.Sprintf("%s%s", i.Name, inds))

		// item returns nil when there is no URL or its format is unknown
		item := func(url, idSuffix, label string) *plateauapi.GenericDatasetItem {
			if url == "" {
				return nil
			}
			f := datasetFormatFromOrDetect(datum.DataFormat, url)
			if f == "" {
				warning = append(warning, fmt.Sprintf("generic %s[%d]: invalid url%s: %s", i.ID, ind, label, url))
				return nil
			}
			return &plateauapi.GenericDatasetItem{
				ID:       plateauapi.NewID(datum.ID+idSuffix, plateauapi.TypeDatasetItem),
				Name:     name,
				URL:      assetURLFromFormat(url, f),
				Format:   f,
				Layers:   layerNamesFrom(datum.LayerName),
				ParentID: id,
			}
		}
		jgd2011 := item(url, "", "")
		jgd2024 := item(urlJGD2024, genericJGD2024IDSuffix, " (jgd2024)")

		// The two versions of a datum are the same choice in two CRSs, as the items of a PLATEAU
		// dataset are: GenericDataset.items returns one of them, and the ID of the JGD2024 one
		// is the ID of the other plus "_jgd2024", by which VIEW pairs them.
		//
		// Unlike a PLATEAU dataset, a datum that has no JGD2024 item is returned for every CRS
		// (no CRS on its item): most use case data has no JGD2024 version, and it is shown in
		// JGD2024 projects with its JGD2011 heights rather than hidden. That is also the case
		// when the JGD2024 version is registered but cannot be used.
		if jgd2024 != nil {
			jgd2024.Crs = lo.ToPtr(plateauapi.CrsJgd2024)
			if jgd2011 != nil {
				jgd2011.Crs = lo.ToPtr(plateauapi.CrsJgd2011)
			}
		}
		if jgd2011 != nil {
			items = append(items, jgd2011)
		}
		if jgd2024 != nil {
			items = append(items, jgd2024)
		}
	}

	var groups []string
	if i.Group != "" {
		groups = strings.Split(i.Group, "/")
	}

	res := plateauapi.GenericDataset{
		ID:                id,
		Name:              standardItemName(i.Name, "", area.Name()),
		Description:       lo.EmptyableToPtr(i.Desc),
		Year:              year,
		RegisterationYear: year,
		OpenDataURL:       lo.EmptyableToPtr(i.OpenDataURL),
		PrefectureID:      area.PrefID,
		PrefectureCode:    area.PrefCode,
		CityID:            area.CityID,
		CityCode:          area.CityCode,
		TypeID:            dt.GetID(),
		TypeCode:          dt.GetCode(),
		Groups:            groups,
		Ar:                i.AR,
		Admin: adminFrom(Admin{
			ItemID:    i.ID,
			Stage:     i.Stage(),
			CMSURL:    cmsinfo.ItemBaseURL(genericModel),
			CreatedAt: i.CreatedAt,
			UpdatedAt: i.UpdatedAt,
		}),
		Items: items,
	}

	return []plateauapi.Dataset{&res}, warning
}
