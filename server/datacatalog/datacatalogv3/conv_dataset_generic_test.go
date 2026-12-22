package datacatalogv3

import (
	"testing"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/plateauapi"
	"github.com/samber/lo"
	"github.com/stretchr/testify/assert"
)

func Test_GenericItem_ToDatasets(t *testing.T) {
	item := &GenericItem{
		ID:          "id",
		Name:        "name",
		Desc:        "desc",
		OpenDataURL: "https://example.com",
		Items: []GenericItemDataset{
			{
				ID:         "id1",
				Name:       "name1",
				Data:       "url1",
				Desc:       "desc1",
				DataFormat: "3D Tiles",
			},
			{
				ID:         "id2",
				Data:       "url2",
				DataFormat: "MVT",
				DataURL:    "https://example.com/a.zip",
				Desc:       "desc2",
				LayerName:  "layer1, layer2",
			},
			// invalid item
			{
				ID: "id3",
			},
		},
		Category: datasetTypeNameUsecase,
	}

	expected := []plateauapi.Dataset{
		&plateauapi.GenericDataset{
			ID:                plateauapi.NewID("id", plateauapi.TypeDataset),
			Name:              "name",
			Description:       lo.EmptyableToPtr("desc"),
			Year:              2023,
			RegisterationYear: 2023,
			OpenDataURL:       lo.EmptyableToPtr("https://example.com"),
			PrefectureID:      lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefectureCode:    lo.ToPtr(plateauapi.AreaCode("11")),
			CityID:            lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode:          lo.ToPtr(plateauapi.AreaCode("11111")),
			TypeID:            plateauapi.NewID("usecase", plateauapi.TypeDatasetType),
			TypeCode:          "usecase",
			Admin: &plateauapi.Admin{
				CMSURL:    "https://example.com/workspace/ws/project/prj/content/gen/details/id",
				CMSItemID: "id",
				Stage:     string(stageAlpha),
			},
			Items: []*plateauapi.GenericDatasetItem{
				{
					ID:       plateauapi.NewID("id1", plateauapi.TypeDatasetItem),
					Name:     "name1",
					URL:      "url1",
					Format:   plateauapi.DatasetFormatCesium3dtiles,
					ParentID: plateauapi.NewID("id", plateauapi.TypeDataset),
				},
				{
					ID:       plateauapi.NewID("id2", plateauapi.TypeDatasetItem),
					Name:     "name 2",
					URL:      "https://example.com/a/{z}/{x}/{y}.mvt",
					Format:   plateauapi.DatasetFormatMvt,
					Layers:   []string{"layer1", "layer2"},
					ParentID: plateauapi.NewID("id", plateauapi.TypeDataset),
				},
			},
		},
	}

	area := &areaContext{
		PrefID:   lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
		PrefCode: lo.ToPtr(plateauapi.AreaCode("11")),
		CityID:   lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
		CityCode: lo.ToPtr(plateauapi.AreaCode("11111")),
		CityItem: &CityItem{
			ID:   "id",
			Year: "令和5年度",
		},
	}

	dts := []plateauapi.DatasetType{
		&plateauapi.GenericDatasetType{
			ID:   plateauapi.NewID("usecase", plateauapi.TypeDatasetType),
			Code: "usecase",
			Name: "ユースケース",
		},
		&plateauapi.GenericDatasetType{
			ID:   plateauapi.NewID("city", plateauapi.TypeDatasetType),
			Code: "city",
			Name: "自治体データ",
		},
	}

	res, warning := item.toDatasets(area, dts, 2023, CMSInfo{
		CMSURL:      "https://example.com",
		WorkspaceID: "ws",
		ProjectID:   "prj",
		ModelIDMap:  ModelIDMap{"generic": "gen"},
	})
	assert.Equal(t, []string{"generic id[2]: invalid url: "}, warning)
	assert.Equal(t, expected, res)
}

func Test_GenericItem_ToDatasets_JGD2024(t *testing.T) {
	item := &GenericItem{
		ID:   "id",
		Name: "name",
		Items: []GenericItemDataset{
			// no JGD2024 version: one item without a CRS, which every CRS gets
			{ID: "id1", Name: "name1", Data: "https://example.com/a.czml", DataFormat: "CZML"},
			// both versions: the same choice in two CRSs
			{
				ID:          "id2",
				Name:        "name2",
				Data:        "https://example.com/b.zip",
				DataJGD2024: "https://example.com/b_2024.zip",
				DataFormat:  "3D Tiles",
			},
			// the URL fields come before the assets, and the format is detected for each
			{
				ID:             "id3",
				Data:           "https://example.com/c.zip",
				DataURL:        "https://example.com/c/tileset.json",
				DataJGD2024:    "https://example.com/c_2024.zip",
				DataURLJGD2024: "https://example.com/c_2024/tileset.json",
			},
			// only the JGD2024 version
			{ID: "id4", Name: "name4", DataURLJGD2024: "https://example.com/d/{z}/{x}/{y}.mvt", DataFormat: "MVT", LayerName: "layer"},
			// invalid item
			{ID: "id5"},
			// a JGD2024 version whose format is unknown is not used, so the datum still has no
			// CRS and every CRS gets it
			{ID: "id6", Name: "name6", Data: "https://example.com/f.czml", DataJGD2024: "https://example.com/f_2024.unknown"},
		},
		Category: datasetTypeNameUsecase,
	}

	dts := []plateauapi.DatasetType{
		&plateauapi.GenericDatasetType{
			ID:   plateauapi.NewID("usecase", plateauapi.TypeDatasetType),
			Code: "usecase",
			Name: "ユースケース",
		},
	}

	res, warning := item.toDatasets(nil, dts, 2025, CMSInfo{})
	assert.Equal(t, []string{
		"generic id[4]: invalid url: ",
		"generic id[5]: invalid url (jgd2024): https://example.com/f_2024.unknown",
	}, warning)
	assert.Len(t, res, 1)

	parent := plateauapi.NewID("id", plateauapi.TypeDataset)
	j2011, j2024 := lo.ToPtr(plateauapi.CrsJgd2011), lo.ToPtr(plateauapi.CrsJgd2024)
	items := res[0].(*plateauapi.GenericDataset).Items
	assert.Equal(t, []*plateauapi.GenericDatasetItem{
		{ID: "di_id1", Name: "name1", URL: "https://example.com/a.czml", Format: plateauapi.DatasetFormatCzml, ParentID: parent},
		{ID: "di_id2", Name: "name2", URL: "https://example.com/b/tileset.json", Format: plateauapi.DatasetFormatCesium3dtiles, Crs: j2011, ParentID: parent},
		{ID: "di_id2_jgd2024", Name: "name2", URL: "https://example.com/b_2024/tileset.json", Format: plateauapi.DatasetFormatCesium3dtiles, Crs: j2024, ParentID: parent},
		{ID: "di_id3", Name: "name 3", URL: "https://example.com/c/tileset.json", Format: plateauapi.DatasetFormatCesium3dtiles, Crs: j2011, ParentID: parent},
		{ID: "di_id3_jgd2024", Name: "name 3", URL: "https://example.com/c_2024/tileset.json", Format: plateauapi.DatasetFormatCesium3dtiles, Crs: j2024, ParentID: parent},
		{ID: "di_id4_jgd2024", Name: "name4", URL: "https://example.com/d/{z}/{x}/{y}.mvt", Format: plateauapi.DatasetFormatMvt, Layers: []string{"layer"}, Crs: j2024, ParentID: parent},
		{ID: "di_id6", Name: "name6", URL: "https://example.com/f.czml", Format: plateauapi.DatasetFormatCzml, ParentID: parent},
	}, items)

	ids := func(items []*plateauapi.GenericDatasetItem) []string {
		return lo.Map(items, func(i *plateauapi.GenericDatasetItem, _ int) string { return i.ID.String() })
	}
	// the item without a JGD2024 version is in both, with its JGD2011 heights
	assert.Equal(t, []string{"di_id1", "di_id2", "di_id3", "di_id6"}, ids(plateauapi.FilterGenericDatasetItems(items, nil)))
	assert.Equal(t, []string{"di_id1", "di_id2_jgd2024", "di_id3_jgd2024", "di_id4_jgd2024", "di_id6"}, ids(plateauapi.FilterGenericDatasetItems(items, j2024)))
}
