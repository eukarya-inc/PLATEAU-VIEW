package cmsintflow

import (
	"context"
	"errors"
	"testing"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/cmsintegration/cmsintegrationcommon"
	"github.com/eukarya-inc/PLATEAU-VIEW/server/plateaucms"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/stretchr/testify/assert"
)

type failingPCMS struct{ PCMS }

func (failingPCMS) PlateauFeatureTypes(context.Context) (plateaucms.PlateauFeatureTypeList, error) {
	return nil, errors.New("cms down")
}

// A transient CMS error while ingesting a result must mark the item failed and
// surface an error, not ack the callback and leave the item "running".
func TestReceiveResultFromFlow_IngestErrorMarksItemFailed(t *testing.T) {
	c := &cmsintegrationcommon.CMSMock{}
	var updates [][]*cms.Field
	var comments []string
	c.MockUpdateItem = func(ctx context.Context, id string, fields, metadataFields []*cms.Field) (*cms.Item, error) {
		assert.Equal(t, "item", id)
		updates = append(updates, metadataFields)
		return nil, nil
	}
	c.MockCommentToItem = func(ctx context.Context, id, comment string) error {
		comments = append(comments, comment)
		return nil
	}
	s := &Services{CMS: c, PCMS: failingPCMS{}}
	conf := &Config{Secret: "secret"}
	id := ID{ItemID: "item", ProjectID: "prj", FeatureType: "bldg", Type: cmsintegrationcommon.ReqTypeQC}

	err := receiveResultFromFlow(context.Background(), s, conf, FlowResult{ID: id.Sign(conf.Secret), Status: "succeeded"})

	assert.ErrorContains(t, err, "cms down")
	assert.Len(t, comments, 1)
	assert.Contains(t, comments[0], "cms down")
	// only the error status: nothing about the run is written to the item
	assert.Len(t, updates, 1)
	assert.Equal(t, "qc_status", updates[0][0].Key)
}

// A conversion started for a CRS must not replace the assets of another CRS.
func TestReceiveResultFromFlow_UnexpectedCRS(t *testing.T) {
	run := func(t *testing.T, outputName string) (dataUpdated bool, comments []string) {
		c := &cmsintegrationcommon.CMSMock{}
		c.MockGetItem = func(ctx context.Context, id string, asset bool) (*cms.Item, error) {
			return &cms.Item{ID: id, Fields: []*cms.Field{{Key: "city", Value: "city"}, {Key: "data", Value: []any{"old"}}}}, nil
		}
		c.MockUploadAsset = func(ctx context.Context, projectID, url string) (string, error) { return "new", nil }
		c.MockAsset = func(ctx context.Context, id string) (*cms.Asset, error) {
			return &cms.Asset{ID: id, URL: "https://example.com/13999_x_op_bldg_3dtiles_lod1.zip"}, nil
		}
		c.MockUpdateItem = func(ctx context.Context, id string, fields, metadataFields []*cms.Field) (*cms.Item, error) {
			for _, f := range fields {
				if f.Key == "data" {
					dataUpdated = true
				}
			}
			return &cms.Item{}, nil
		}
		c.MockCommentToItem = func(ctx context.Context, id, comment string) error {
			comments = append(comments, comment)
			return nil
		}
		s := &Services{CMS: c, PCMS: reconvertPCMS{
			featureTypes: plateaucms.PlateauFeatureTypeList{{Code: "bldg", Conv: true}},
		}}
		conf := &Config{Secret: "secret"}
		id := ID{ItemID: "item", ProjectID: "prj", FeatureType: "bldg", Type: cmsintegrationcommon.ReqTypeConv, CRS: cmsintegrationcommon.CRSJGD2024}

		err := receiveResultFromFlow(context.Background(), s, conf, FlowResult{
			ID: id.Sign(conf.Secret), Status: "succeeded",
			Outputs: []string{"https://example.com/" + outputName},
		})
		assert.NoError(t, err)
		return
	}

	t.Run("jgd2011 output is rejected", func(t *testing.T) {
		updated, comments := run(t, "13999_x_op_bldg_3dtiles_lod1.zip")
		assert.False(t, updated)
		assert.Len(t, comments, 1)
		assert.Contains(t, comments[0], "測地系")
	})

	t.Run("jgd2024 output is merged", func(t *testing.T) {
		updated, _ := run(t, "13999_x_op_bldg_3dtiles_lod1_jgd2024.zip")
		assert.True(t, updated)
	})
}

// The converted assets go to the group that holds the same data, whatever its key is.
func TestMatchConvertedKeysWithOutputKey(t *testing.T) {
	const p = "https://example.com/assets/04100_sendai-shi_city_2024_citygml_1_op_"
	names := map[string]string{
		"u2011":  p + "urf_UseDistrict_mvt.zip",
		"u2024":  p + "urf_UseDistrict_mvt_lod1_jgd2024.zip",
		"v3":     p + "veg_PlantCover_3dtiles_lod1.zip",
		"vm":     p + "veg_PlantCover_mvt_lod1.zip",
		"h2011":  p + "urf_HeightControlDistrict_mvt.zip",
		"f2011":  p + "fld_natl_natorigawa_natorigawa_3dtiles_l1.zip",
		"e1":     p + "urf_ScenicDistrict_mvt.zip",
		"e2":     p + "urf_LandscapeZone_mvt.zip",
		"n2011":  p + "urf_UseDistrict_mvt.zip",
		"n2024":  p + "urf_UseDistrict_mvt_lod1_jgd2024.zip",
		"nv3":    p + "veg_PlantCover_3dtiles_lod1_jgd2024.zip",
		"nvm":    p + "veg_PlantCover_mvt_lod1_jgd2024.zip",
		"nh":     p + "urf_HeightControlDistrict_mvt_lod1_jgd2024.zip",
		"nf":     p + "fld_natl_natorigawa_natorigawa_3dtiles_l1_jgd2024.zip",
		"ne":     p + "urf_LandscapeZone_mvt_lod1_jgd2024.zip",
		"nother": p + "urf_FirePreventionDistrict_mvt_lod1_jgd2024.zip",
	}
	conv := func(ids ...string) map[string][]string {
		res := map[string][]string{}
		for _, id := range ids {
			k := getOutputKey(names[id])
			res[k] = append(res[k], id)
		}
		return res
	}

	existing := []cmsintegrationcommon.FeatureItemDatum{
		// keys of an older conversion: without the format, 3D Tiles and MVT in one group
		{ID: "iu", Key: "urf_UseDistrict", Data: []string{"u2011", "deleted"}, Desc: "desc"},
		{ID: "iv", Key: "veg_PlantCover", Data: []string{"v3", "vm"}},
		{ID: "if", Key: "fld/natl/natorigawa_natorigawa", Data: []string{"f2011"}, Name: "name"},
		// a key of the conversion now
		{ID: "ih", Key: "urf_HeightControlDistrict_mvt", Data: []string{"h2011"}},
		// groups without a key cannot be told apart, so they are not chosen
		{ID: "ie1", Data: []string{"e1"}},
		{ID: "ie2", Data: []string{"e2"}},
	}
	assert.Equal(t, map[string][]string{
		"urf_UseDistrict":                {"n2024"},
		"veg_PlantCover":                 {"nv3", "nvm"},
		"fld/natl/natorigawa_natorigawa": {"nf"},
		"urf_HeightControlDistrict_mvt":  {"nh"},
		"urf_LandscapeZone_mvt":          {"ne"},
		// no group has the data: a new group
		"urf_FirePreventionDistrict_mvt": {"nother"},
	}, cmsintegrationcommon.MatchConvertedKeys(existing, conv("n2024", "nv3", "nvm", "nh", "nf", "ne", "nother"), names, getOutputKey))

	// An item that an earlier conversion split into a new group before the old one comes back
	// to the old group, which has the description, with either CRS.
	split := []cmsintegrationcommon.FeatureItemDatum{
		{ID: "new", Key: "urf_UseDistrict_mvt", Data: []string{"u2024"}},
		{ID: "old", Key: "urf_UseDistrict", Data: []string{"u2011"}, Desc: "desc"},
	}
	newID := func() string { return "x" }
	for _, id := range []string{"n2011", "n2024"} {
		matched := cmsintegrationcommon.MatchConvertedKeys(split, conv(id), names, getOutputKey)
		assert.Equal(t, map[string][]string{"urf_UseDistrict": {id}}, matched)
	}
	res, err := cmsintegrationcommon.MergeConvertedItems(split, map[string][]string{"urf_UseDistrict": {"n2011"}}, []string{"urf_UseDistrict"}, names, newID)
	assert.NoError(t, err)
	assert.Equal(t, []cmsintegrationcommon.FeatureItemDatum{
		{ID: "old", Key: "urf_UseDistrict", Data: []string{"n2011"}},
		{ID: "new", Key: "urf_UseDistrict_mvt", Data: []string{"u2024"}},
	}, res)
	res, err = cmsintegrationcommon.MergeConvertedItems(split, map[string][]string{"urf_UseDistrict": {"n2024"}}, []string{"urf_UseDistrict"}, names, newID)
	assert.NoError(t, err)
	// the new group is left with no assets and is removed
	assert.Equal(t, []cmsintegrationcommon.FeatureItemDatum{
		{ID: "old", Key: "urf_UseDistrict", Data: []string{"n2024", "u2011"}},
	}, res)
}
