package datacatalogv3

import (
	"testing"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/plateauapi"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/samber/lo"
	"github.com/stretchr/testify/assert"
)

func TestPlateauDataset_ToDatasets_Interior(t *testing.T) {
	item := &PlateauFeatureItem{
		ID:   "id",
		Desc: "desc",
		Data: []string{
			"https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11112_hoge-ku_lod1.zip",
			"https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11112_hoge-ku_lod1_interior.zip",
			"https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11112_hoge-ku_lod2.zip",
			"https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11112_hoge-ku_lod2_interior.zip",
		},
	}

	opts := ToPlateauDatasetsOptions{
		ID: "id",
		Area: &areaContext{
			City: &plateauapi.City{
				ID:   plateauapi.NewID("11111", plateauapi.TypeCity),
				Code: plateauapi.AreaCode("11111"),
				Name: "bar市",
			},
			CityID:   lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode: lo.ToPtr(plateauapi.AreaCode("11111")),
			Pref: &plateauapi.Prefecture{
				ID:   plateauapi.NewID("11", plateauapi.TypePrefecture),
				Code: plateauapi.AreaCode("11"),
			},
			PrefID:   lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefCode: lo.ToPtr(plateauapi.AreaCode("11")),
			CityItem: &CityItem{
				ID:          "cityid",
				Year:        "2023年",
				CityNameEn:  "bar-shi",
				CityCode:    "11111",
				OpenDataURL: "https://www.geospatial.jp/ckan/dataset/plateau-11111-bar-shi-2023",
			},
			Wards: []*plateauapi.Ward{
				{
					ID:             plateauapi.NewID("11112", plateauapi.TypeWard),
					Name:           "hoge区",
					Type:           plateauapi.AreaTypeWard,
					Code:           plateauapi.AreaCode("11112"),
					PrefectureID:   plateauapi.NewID("11", plateauapi.TypePrefecture),
					PrefectureCode: plateauapi.AreaCode("11"),
					CityID:         plateauapi.NewID("11111", plateauapi.TypeCity),
					CityCode:       plateauapi.AreaCode("11111"),
				},
			},
		},
		Spec: &plateauapi.PlateauSpecMinor{
			ID:           plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
			MajorVersion: 3,
			Year:         2023,
			Version:      "3.2",
		},
		DatasetType: &plateauapi.PlateauDatasetType{
			ID:   plateauapi.NewID("bldg", plateauapi.TypeDatasetType),
			Code: "bldg",
			Name: "建築物モデル",
		},
		Year: 2024,
		FeatureType: &FeatureType{
			Code: "bldg",
		},
	}

	datasets, warning := item.toDatasets(opts)
	assert.Empty(t, warning)
	assert.Len(t, datasets, 2)

	// Check regular dataset
	regularDatasets := lo.Filter(datasets, func(d *plateauapi.PlateauDataset, _ int) bool {
		return d.ID == plateauapi.NewID("11112_bldg", plateauapi.TypeDataset)
	})
	assert.Len(t, regularDatasets, 1)
	regularDataset := regularDatasets[0]

	assert.Equal(t, "建築物モデル（hoge区）", regularDataset.Name)
	assert.Len(t, regularDataset.Items, 2)

	// Check interior dataset
	interiorDatasets := lo.Filter(datasets, func(d *plateauapi.PlateauDataset, _ int) bool {
		return d.ID == plateauapi.NewID("11112_bldg_interior", plateauapi.TypeDataset)
	})
	assert.Len(t, interiorDatasets, 1)
	interiorDataset := interiorDatasets[0]

	assert.Equal(t, "建築物モデル（屋内）（hoge区）", interiorDataset.Name)
	assert.Nil(t, interiorDataset.Subcode) // bldg type doesn't use subcode
	assert.Len(t, interiorDataset.Items, 2)
}

func TestPlateauDataset_ToWards(t *testing.T) {
	dic := `{
		"admin": [
			{
				"code": "11112",
				"name": "bar-shi_bar-ku",
				"description": "bar市 hoge区"
			},
			{
				"code": "11113",
				"name": "foo-shi_foo-ku",
				"description": "foo区"
			}
		]
	}`

	item := &PlateauFeatureItem{
		ID:  "id",
		Dic: dic,
	}

	expected := []*plateauapi.Ward{
		{
			ID:             plateauapi.NewID("11112", plateauapi.TypeWard),
			Name:           "hoge区",
			Type:           plateauapi.AreaTypeWard,
			Code:           plateauapi.AreaCode("11112"),
			ParentID:       lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			PrefectureID:   plateauapi.NewID("11", plateauapi.TypePrefecture),
			PrefectureCode: plateauapi.AreaCode("11"),
			CityID:         plateauapi.NewID("11111", plateauapi.TypeCity),
			CityCode:       plateauapi.AreaCode("11111"),
		},
		{
			ID:             plateauapi.NewID("11113", plateauapi.TypeWard),
			Name:           "foo区",
			Type:           plateauapi.AreaTypeWard,
			Code:           plateauapi.AreaCode("11113"),
			ParentID:       lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			PrefectureID:   plateauapi.NewID("11", plateauapi.TypePrefecture),
			PrefectureCode: plateauapi.AreaCode("11"),
			CityID:         plateauapi.NewID("11111", plateauapi.TypeCity),
			CityCode:       plateauapi.AreaCode("11111"),
		},
	}

	pref := &plateauapi.Prefecture{
		ID:   plateauapi.NewID("11", plateauapi.TypePrefecture),
		Code: plateauapi.AreaCode("11"),
	}

	city := &plateauapi.City{
		ID:   plateauapi.NewID("11111", plateauapi.TypeCity),
		Code: plateauapi.AreaCode("11111"),
	}

	res := item.toWards(pref, city)
	assert.Equal(t, expected, res)
}

func TestPlateauDataset_ToDatasets_Bldg(t *testing.T) {
	item := &PlateauFeatureItem{
		ID:   "id",
		Desc: "desc",
		Data: []string{
			"https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11112_hoge-ku_lod1.zip",
			"https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11112_hoge-ku_lod1_no_texture.zip",
			"https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11112_hoge-ku_lod2.zip",
			"https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11113_foo-ku_lod11.zip",
		},
	}

	expected := []*plateauapi.PlateauDataset{
		{
			ID:                 plateauapi.NewID("11112_bldg", plateauapi.TypeDataset),
			Name:               "建築物モデル（hoge区）",
			Description:        lo.ToPtr("desc"),
			Year:               2023,
			RegisterationYear:  2024,
			OpenDataURL:        lo.ToPtr("https://www.geospatial.jp/ckan/dataset/plateau-11111-bar-shi-2023"),
			PrefectureID:       lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefectureCode:     lo.ToPtr(plateauapi.AreaCode("11")),
			CityID:             lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode:           lo.ToPtr(plateauapi.AreaCode("11111")),
			WardID:             lo.ToPtr(plateauapi.NewID("11112", plateauapi.TypeWard)),
			WardCode:           lo.ToPtr(plateauapi.AreaCode("11112")),
			TypeID:             plateauapi.NewID("bldg", plateauapi.TypeDatasetType),
			TypeCode:           "bldg",
			PlateauSpecMinorID: plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
			Ar:                 true,
			Admin: &plateauapi.Admin{
				CMSItemID: "cityid",
				CMSURL:    "https://example.com/workspace/ws/project/prj/content/BLDG/details/cityid",
				Stage:     string(stageAlpha),
			},
			Items: []*plateauapi.PlateauDatasetItem{
				{
					ID:            plateauapi.NewID("11112_bldg_lod1", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "LOD1",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11112_hoge-ku_lod1/tileset.json",
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
					ParentID:      plateauapi.NewID("11112_bldg", plateauapi.TypeDataset),
					Lod:           lo.ToPtr(1),
					LodEx:         nil,
					Texture:       lo.ToPtr(plateauapi.TextureTexture),
				},
				{
					ID:            plateauapi.NewID("11112_bldg_lod1_no_texture", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "LOD1（テクスチャなし）",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11112_hoge-ku_lod1_no_texture/tileset.json",
					ParentID:      plateauapi.NewID("11112_bldg", plateauapi.TypeDataset),
					Lod:           lo.ToPtr(1),
					LodEx:         nil,
					Texture:       lo.ToPtr(plateauapi.TextureNone),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
				},
				{
					ID:            plateauapi.NewID("11112_bldg_lod2", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "LOD2",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11112_hoge-ku_lod2/tileset.json",
					ParentID:      plateauapi.NewID("11112_bldg", plateauapi.TypeDataset),
					Lod:           lo.ToPtr(2),
					LodEx:         nil,
					Texture:       lo.ToPtr(plateauapi.TextureTexture),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
				},
			},
		},
		{
			ID:                 plateauapi.NewID("11113_bldg", plateauapi.TypeDataset),
			Name:               "建築物モデル（foo区）",
			Description:        lo.ToPtr("desc"),
			Year:               2023,
			RegisterationYear:  2024,
			OpenDataURL:        lo.ToPtr("https://www.geospatial.jp/ckan/dataset/plateau-11111-bar-shi-2023"),
			PrefectureID:       lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefectureCode:     lo.ToPtr(plateauapi.AreaCode("11")),
			CityID:             lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode:           lo.ToPtr(plateauapi.AreaCode("11111")),
			WardID:             lo.ToPtr(plateauapi.NewID("11113", plateauapi.TypeWard)),
			WardCode:           lo.ToPtr(plateauapi.AreaCode("11113")),
			TypeID:             plateauapi.NewID("bldg", plateauapi.TypeDatasetType),
			TypeCode:           "bldg",
			PlateauSpecMinorID: plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
			Ar:                 true,
			Admin: &plateauapi.Admin{
				CMSItemID: "cityid",
				CMSURL:    "https://example.com/workspace/ws/project/prj/content/BLDG/details/cityid",
				Stage:     string(stageAlpha),
			},
			Items: []*plateauapi.PlateauDatasetItem{
				{
					ID:            plateauapi.NewID("11113_bldg_lod11", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "LOD1.1",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_bldg_3dtiles_11113_foo-ku_lod11/tileset.json",
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
					ParentID:      plateauapi.NewID("11113_bldg", plateauapi.TypeDataset),
					Lod:           lo.ToPtr(1),
					LodEx:         lo.ToPtr(1),
					Texture:       lo.ToPtr(plateauapi.TextureTexture),
				},
			},
		},
	}

	area := &areaContext{
		Pref: &plateauapi.Prefecture{},
		City: &plateauapi.City{
			Name: "bar市",
			Code: "11111",
		},
		PrefID:   lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
		CityID:   lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
		PrefCode: lo.ToPtr(plateauapi.AreaCode("11")),
		CityCode: lo.ToPtr(plateauapi.AreaCode("11111")),
		CityItem: &CityItem{
			ID:         "cityid",
			Year:       "2023年",
			CityNameEn: "bar-shi",
			CityCode:   "11111",
		},
		Wards: []*plateauapi.Ward{
			{
				ID:   plateauapi.NewID("11112", plateauapi.TypeWard),
				Code: plateauapi.AreaCode("11112"),
				Name: "hoge区",
			},
			{
				ID:   plateauapi.NewID("11113", plateauapi.TypeWard),
				Code: plateauapi.AreaCode("11113"),
				Name: "foo区",
			},
		},
	}

	dts := &plateauapi.PlateauDatasetType{
		ID:   plateauapi.NewID("bldg", plateauapi.TypeDatasetType),
		Code: "bldg",
		Name: "建築物モデル",
	}

	spec := &plateauapi.PlateauSpecMinor{
		ID:           plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
		Name:         "第3.2版",
		MajorVersion: 3,
		Version:      "3.2",
		Year:         2023,
		ParentID:     plateauapi.NewID("3", plateauapi.TypePlateauSpec),
	}

	layerNames := LayerNames{}

	opts := ToPlateauDatasetsOptions{
		ID:          "cityid",
		Area:        area,
		Spec:        spec,
		DatasetType: dts,
		LayerNames:  layerNames,
		FeatureType: &FeatureType{},
		Year:        2024,
		CMSInfo: CMSInfo{
			CMSURL:      "https://example.com",
			WorkspaceID: "ws",
			ProjectID:   "prj",
			ModelIDMap: ModelIDMap{
				"bldg": "BLDG",
			},
		},
	}
	res, warning := item.toDatasets(opts)
	assert.Nil(t, warning)
	assert.Equal(t, expected, res)
}

func TestPlateauDataset_ToDatasets_Tnm(t *testing.T) {
	item := &PlateauFeatureItem{
		ID:   "id",
		Desc: "desc",
		Items: []PlateauFeatureItemDatum{
			{
				ID: "id1",
				Data: []string{
					"https://example.com/11111_bar-shi_city_2023_citygml_1_op_tnm_AAA_3dtiles.zip",
					"https://example.com/11111_bar-shi_city_2023_citygml_1_op_tnm_AAA_3dtiles_no_texture.zip",
				},
				Desc: "desc1",
			},
			{
				ID: "id2",
				Data: []string{
					"https://example.com/11111_bar-shi_city_2023_citygml_1_op_tnm_BBB_3dtiles.zip",
				},
				Desc: "desc2",
			},
		},
		Dic: `{
			"tnm": [
				{ "name": "AAA", "description": "AAA!" },
				{ "name": "BBB", "description": "BBB!" }
			]
		}`,
	}

	expected := []*plateauapi.PlateauDataset{
		{
			ID:                 plateauapi.NewID("11111_tnm_AAA", plateauapi.TypeDataset),
			Name:               "津波浸水想定区域モデル AAA!（bar市）",
			Subname:            lo.ToPtr("AAA!"),
			Subcode:            lo.ToPtr("AAA"),
			Description:        lo.ToPtr("desc1"),
			Year:               2023,
			RegisterationYear:  2024,
			PrefectureID:       lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefectureCode:     lo.ToPtr(plateauapi.AreaCode("11")),
			CityID:             lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode:           lo.ToPtr(plateauapi.AreaCode("11111")),
			TypeID:             plateauapi.NewID("tnm", plateauapi.TypeDatasetType),
			TypeCode:           "tnm",
			Ar:                 true,
			PlateauSpecMinorID: plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
			Items: []*plateauapi.PlateauDatasetItem{
				{
					ID:            plateauapi.NewID("11111_tnm_AAA", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "AAA!",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_tnm_AAA_3dtiles/tileset.json",
					Texture:       lo.ToPtr(plateauapi.TextureTexture),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
					ParentID:      plateauapi.NewID("11111_tnm_AAA", plateauapi.TypeDataset),
				},
				{
					ID:            plateauapi.NewID("11111_tnm_AAA_no_texture", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "AAA!（テクスチャなし）",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_tnm_AAA_3dtiles_no_texture/tileset.json",
					Texture:       lo.ToPtr(plateauapi.TextureNone),
					ParentID:      plateauapi.NewID("11111_tnm_AAA", plateauapi.TypeDataset),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
				},
			},
		},
		{
			ID:                 plateauapi.NewID("11111_tnm_BBB", plateauapi.TypeDataset),
			Name:               "津波浸水想定区域モデル BBB!（bar市）",
			Subname:            lo.ToPtr("BBB!"),
			Subcode:            lo.ToPtr("BBB"),
			Description:        lo.ToPtr("desc2"),
			Year:               2023,
			RegisterationYear:  2024,
			PrefectureID:       lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefectureCode:     lo.ToPtr(plateauapi.AreaCode("11")),
			CityID:             lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode:           lo.ToPtr(plateauapi.AreaCode("11111")),
			TypeID:             plateauapi.NewID("tnm", plateauapi.TypeDatasetType),
			TypeCode:           "tnm",
			Ar:                 true,
			PlateauSpecMinorID: plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
			Items: []*plateauapi.PlateauDatasetItem{
				{
					ID:            plateauapi.NewID("11111_tnm_BBB", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "BBB!",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_tnm_BBB_3dtiles/tileset.json",
					Texture:       lo.ToPtr(plateauapi.TextureTexture),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
					ParentID:      plateauapi.NewID("11111_tnm_BBB", plateauapi.TypeDataset),
				},
			},
		},
	}

	area := &areaContext{
		Pref: &plateauapi.Prefecture{},
		City: &plateauapi.City{
			Name: "bar市",
			Code: "11111",
		},
		PrefID:   lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
		CityID:   lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
		PrefCode: lo.ToPtr(plateauapi.AreaCode("11")),
		CityCode: lo.ToPtr(plateauapi.AreaCode("11111")),
		CityItem: &CityItem{
			Year: "2023年",
			Public: map[string]bool{
				"tnm": true,
			},
		},
	}

	dts := &plateauapi.PlateauDatasetType{
		ID:   plateauapi.NewID("tnm", plateauapi.TypeDatasetType),
		Code: "tnm",
		Name: "津波浸水想定区域モデル",
	}

	spec := &plateauapi.PlateauSpecMinor{
		ID:           plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
		Name:         "第3.2版",
		MajorVersion: 3,
		Version:      "3.2",
		Year:         2023,
		ParentID:     plateauapi.NewID("3", plateauapi.TypePlateauSpec),
	}

	layerNames := LayerNames{}

	opts := ToPlateauDatasetsOptions{
		Area:        area,
		Spec:        spec,
		DatasetType: dts,
		LayerNames:  layerNames,
		FeatureType: &FeatureType{},
		Year:        2024,
	}
	res, warning := item.toDatasets(opts)
	assert.Nil(t, warning)
	assert.Equal(t, expected, res)
}

func TestPlateauDataset_ToDatasets_Fld(t *testing.T) {
	item := &PlateauFeatureItem{
		ID:   "id",
		Desc: "desc",
		Items: []PlateauFeatureItemDatum{
			{
				ID: "id1",
				Data: []string{
					"https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_natl_yabegawa_haegawa_3dtiles_l1.zip",
					"https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_natl_yabegawa_haegawa_3dtiles_l1_no_texture.zip",
					"https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_natl_yabegawa_haegawa_3dtiles_l2_no_texture.zip",
				},
				Desc: "desc1",
			},
			{
				ID: "id2",
				Data: []string{
					"https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_natl_yodogawa_ujigawa_3dtiles_l1_no_texture.zip",
				},
				Desc: "desc2",
			},
			{
				ID: "id3",
				Data: []string{
					"https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_pref_yodogawa_ujigawa_3dtiles_l1-p1-0001_no_texture.zip",
				},
				Desc: "desc3",
			},
			{
				ID: "id4",
				Data: []string{
					"https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_pref_yodogawa_ujigawa_3dtiles_l2-p1-0001_no_texture.zip",
				},
				Desc: "desc4",
			},
		},
		Dic: `{
			"fld": [
				{ "name": "yabegawa_haegawa_l1", "description": "矢部川水系八重川", "scale": "計画規模", "admin": "国" },
				{ "name": "yabegawa_haegawa_l2", "description": "矢部川水系八重川", "scale": "想定最大規模", "admin": "国" },
				{ "name": "yodogawa_ujigawa_l1", "description": "淀川水系宇治川", "scale": "計画規模", "admin": "国" },
				{ "name": "yodogawa_ujigawa_l1-p1-0001", "description": "淀川水系宇治川", "scale": "計画規模", "admin": "都道府県", "suffix": "p1-0001" },
				{ "name": "yodogawa_ujigawa_l2-p1-0001", "description": "淀川水系宇治川", "scale": "想定最大規模", "admin": "都道府県", "suffix": "p1-0001" }
			]
		}`,
	}

	expected := []*plateauapi.PlateauDataset{
		{
			ID:                 plateauapi.NewID("11111_fld_natl_yabegawa_haegawa", plateauapi.TypeDataset),
			Name:               "洪水浸水想定区域モデル 矢部川水系八重川（国管理区間）（bar市）",
			Subname:            lo.ToPtr("矢部川水系八重川（国管理区間）"),
			Subcode:            lo.ToPtr("natl_yabegawa_haegawa"),
			Description:        lo.ToPtr("desc1"),
			Year:               2023,
			RegisterationYear:  2023,
			PrefectureID:       lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefectureCode:     lo.ToPtr(plateauapi.AreaCode("11")),
			CityID:             lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode:           lo.ToPtr(plateauapi.AreaCode("11111")),
			TypeID:             plateauapi.NewID("fld", plateauapi.TypeDatasetType),
			TypeCode:           "fld",
			PlateauSpecMinorID: plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
			Ar:                 true,
			Admin: &plateauapi.Admin{
				Stage: string(stageBeta),
			},
			Items: []*plateauapi.PlateauDatasetItem{
				{
					ID:            plateauapi.NewID("11111_fld_natl_yabegawa_haegawa_l1", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "計画規模",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_natl_yabegawa_haegawa_3dtiles_l1_no_texture/tileset.json",
					Texture:       lo.ToPtr(plateauapi.TextureNone),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
					ParentID:      plateauapi.NewID("11111_fld_natl_yabegawa_haegawa", plateauapi.TypeDataset),
					FloodingScale: lo.ToPtr(plateauapi.FloodingScalePlanned),
				},
				{
					ID:            plateauapi.NewID("11111_fld_natl_yabegawa_haegawa_l2", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "想定最大規模",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_natl_yabegawa_haegawa_3dtiles_l2_no_texture/tileset.json",
					Texture:       lo.ToPtr(plateauapi.TextureNone),
					ParentID:      plateauapi.NewID("11111_fld_natl_yabegawa_haegawa", plateauapi.TypeDataset),
					FloodingScale: lo.ToPtr(plateauapi.FloodingScaleExpectedMaximum),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
				},
			},
			River: &plateauapi.River{
				Name:  "矢部川水系八重川",
				Admin: plateauapi.RiverAdminNational,
			},
		},
		{
			ID:                 plateauapi.NewID("11111_fld_natl_yodogawa_ujigawa", plateauapi.TypeDataset),
			Name:               "洪水浸水想定区域モデル 淀川水系宇治川（国管理区間）（bar市）",
			Subname:            lo.ToPtr("淀川水系宇治川（国管理区間）"),
			Subcode:            lo.ToPtr("natl_yodogawa_ujigawa"),
			Description:        lo.ToPtr("desc2"),
			Year:               2023,
			RegisterationYear:  2023,
			PrefectureID:       lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefectureCode:     lo.ToPtr(plateauapi.AreaCode("11")),
			CityID:             lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode:           lo.ToPtr(plateauapi.AreaCode("11111")),
			TypeID:             plateauapi.NewID("fld", plateauapi.TypeDatasetType),
			TypeCode:           "fld",
			PlateauSpecMinorID: plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
			Ar:                 true,
			Admin: &plateauapi.Admin{
				Stage: string(stageBeta),
			},
			Items: []*plateauapi.PlateauDatasetItem{
				{
					ID:            plateauapi.NewID("11111_fld_natl_yodogawa_ujigawa_l1", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "計画規模",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_natl_yodogawa_ujigawa_3dtiles_l1_no_texture/tileset.json",
					Texture:       lo.ToPtr(plateauapi.TextureNone),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
					ParentID:      plateauapi.NewID("11111_fld_natl_yodogawa_ujigawa", plateauapi.TypeDataset),
					FloodingScale: lo.ToPtr(plateauapi.FloodingScalePlanned),
				},
			},
			River: &plateauapi.River{
				Name:  "淀川水系宇治川",
				Admin: plateauapi.RiverAdminNational,
			},
		},
		{
			ID:                 plateauapi.NewID("11111_fld_pref_yodogawa_ujigawa-p1-0001", plateauapi.TypeDataset),
			Name:               "洪水浸水想定区域モデル 淀川水系宇治川（都道府県管理区間）（bar市）",
			Subname:            lo.ToPtr("淀川水系宇治川（都道府県管理区間）"),
			Subcode:            lo.ToPtr("pref_yodogawa_ujigawa-p1-0001"),
			Description:        lo.ToPtr("desc3"),
			Year:               2023,
			RegisterationYear:  2023,
			PrefectureID:       lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefectureCode:     lo.ToPtr(plateauapi.AreaCode("11")),
			CityID:             lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode:           lo.ToPtr(plateauapi.AreaCode("11111")),
			TypeID:             plateauapi.NewID("fld", plateauapi.TypeDatasetType),
			TypeCode:           "fld",
			PlateauSpecMinorID: plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
			Ar:                 true,
			Admin: &plateauapi.Admin{
				Stage: string(stageBeta),
			},
			Items: []*plateauapi.PlateauDatasetItem{
				{
					ID:            plateauapi.NewID("11111_fld_pref_yodogawa_ujigawa-p1-0001_l1", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "計画規模（p1-0001）",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_pref_yodogawa_ujigawa_3dtiles_l1-p1-0001_no_texture/tileset.json",
					Texture:       lo.ToPtr(plateauapi.TextureNone),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
					ParentID:      plateauapi.NewID("11111_fld_pref_yodogawa_ujigawa-p1-0001", plateauapi.TypeDataset),
					FloodingScale: lo.ToPtr(plateauapi.FloodingScalePlanned),
				},
				{
					ID:            plateauapi.NewID("11111_fld_pref_yodogawa_ujigawa-p1-0001_l2", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "想定最大規模（p1-0001）",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_fld_pref_yodogawa_ujigawa_3dtiles_l2-p1-0001_no_texture/tileset.json",
					Texture:       lo.ToPtr(plateauapi.TextureNone),
					ParentID:      plateauapi.NewID("11111_fld_pref_yodogawa_ujigawa-p1-0001", plateauapi.TypeDataset),
					FloodingScale: lo.ToPtr(plateauapi.FloodingScaleExpectedMaximum),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
				},
			},
			River: &plateauapi.River{
				Name:  "淀川水系宇治川",
				Admin: plateauapi.RiverAdminPrefecture,
			},
		},
	}

	area := &areaContext{
		Pref: &plateauapi.Prefecture{},
		City: &plateauapi.City{
			Name: "bar市",
			Code: "11111",
		},
		PrefID:   lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
		CityID:   lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
		PrefCode: lo.ToPtr(plateauapi.AreaCode("11")),
		CityCode: lo.ToPtr(plateauapi.AreaCode("11111")),
		CityItem: &CityItem{
			Year: "2023年",
			PlateauDataStatus: &cms.Tag{
				Name: string(ManagementStatusReady),
			},
		},
	}

	dts := &plateauapi.PlateauDatasetType{
		ID:   plateauapi.NewID("fld", plateauapi.TypeDatasetType),
		Code: "fld",
		Name: "洪水浸水想定区域モデル",
	}

	spec := &plateauapi.PlateauSpecMinor{
		ID:           plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
		Name:         "第3.2版",
		MajorVersion: 3,
		Version:      "3.2",
		Year:         2023,
		ParentID:     plateauapi.NewID("3", plateauapi.TypePlateauSpec),
	}

	layerNames := LayerNames{}

	opts := ToPlateauDatasetsOptions{
		Area:        area,
		Spec:        spec,
		DatasetType: dts,
		LayerNames:  layerNames,
		FeatureType: &FeatureType{
			HideTexture: true,
		},
		Year: 2023,
	}
	res, warning := item.toDatasets(opts)
	assert.Nil(t, warning)
	assert.Equal(t, expected, res)
}

func TestPlateauDataset_ToDatasets_Veg(t *testing.T) {
	item := &PlateauFeatureItem{
		ID:   "id",
		Desc: "desc",
		Data: []string{
			"https://example.com/11111_bar-shi_city_2023_citygml_1_op_veg_PlantCover_3dtiles_lod3.zip",
			"https://example.com/11111_bar-shi_city_2023_citygml_1_op_veg_SolitaryVegetationObject_3dtiles_lod3.zip",
		},
		Dic: `{
			"veg" : [
				{
					"name" : "PlantCover",
					"description" : "植被"
				},
				{
					"name" : "SolitaryVegetationObject",
					"description" : "単独木"
				}
			]
		}`,
		Group: "group1/group2",
	}

	expected := []*plateauapi.PlateauDataset{
		{
			ID:                 plateauapi.NewID("11111_veg", plateauapi.TypeDataset),
			Name:               "植生モデル（bar市）",
			Description:        lo.ToPtr("desc"),
			Year:               2023,
			RegisterationYear:  2023,
			PrefectureID:       lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefectureCode:     lo.ToPtr(plateauapi.AreaCode("11")),
			CityID:             lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode:           lo.ToPtr(plateauapi.AreaCode("11111")),
			TypeID:             plateauapi.NewID("veg", plateauapi.TypeDatasetType),
			TypeCode:           "veg",
			PlateauSpecMinorID: plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
			Groups:             []string{"group1", "group2"},
			Ar:                 true,
			Admin: &plateauapi.Admin{
				Stage: string(stageBeta),
			},
			Items: []*plateauapi.PlateauDatasetItem{
				{
					ID:            plateauapi.NewID("11111_veg_PlantCover_lod3", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "植被 LOD3",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_veg_PlantCover_3dtiles_lod3/tileset.json",
					Texture:       lo.ToPtr(plateauapi.TextureTexture),
					Lod:           lo.ToPtr(3),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
					ParentID:      plateauapi.NewID("11111_veg", plateauapi.TypeDataset),
				},
				{
					ID:            plateauapi.NewID("11111_veg_SolitaryVegetationObject_lod3", plateauapi.TypeDatasetItem),
					Format:        plateauapi.DatasetFormatCesium3dtiles,
					FormatVersion: lo.ToPtr("1.0"),
					Name:          "単独木 LOD3",
					URL:           "https://example.com/11111_bar-shi_city_2023_citygml_1_op_veg_SolitaryVegetationObject_3dtiles_lod3/tileset.json",
					Texture:       lo.ToPtr(plateauapi.TextureTexture),
					Lod:           lo.ToPtr(3),
					ParentID:      plateauapi.NewID("11111_veg", plateauapi.TypeDataset),
					Crs:           lo.ToPtr(plateauapi.CrsJgd2011),
					AttributeSet:  lo.ToPtr(plateauapi.AttributeSetDefault),
				},
			},
		},
	}

	area := &areaContext{
		Pref: &plateauapi.Prefecture{},
		City: &plateauapi.City{
			Name: "bar市",
			Code: "11111",
		},
		PrefID:   lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
		CityID:   lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
		PrefCode: lo.ToPtr(plateauapi.AreaCode("11")),
		CityCode: lo.ToPtr(plateauapi.AreaCode("11111")),
		CityItem: &CityItem{
			Year: "2023年",
			PlateauDataStatus: &cms.Tag{
				Name: string(ManagementStatusReady),
			},
		},
	}

	dts := &plateauapi.PlateauDatasetType{
		ID:   plateauapi.NewID("veg", plateauapi.TypeDatasetType),
		Code: "veg",
		Name: "植生モデル",
	}

	spec := &plateauapi.PlateauSpecMinor{
		ID:           plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
		Name:         "第3.2版",
		MajorVersion: 3,
		Version:      "3.2",
		Year:         2023,
		ParentID:     plateauapi.NewID("3", plateauapi.TypePlateauSpec),
	}

	layerNames := LayerNames{}

	opts := ToPlateauDatasetsOptions{
		Area:        area,
		Spec:        spec,
		DatasetType: dts,
		LayerNames:  layerNames,
		FeatureType: &FeatureType{},
		Year:        2023,
	}
	res, warning := item.toDatasets(opts)
	assert.Nil(t, warning)
	assert.Equal(t, expected, res)
}

func TestPlateauDataset_ToDatasets_Gen(t *testing.T) {
	item := &PlateauFeatureItem{
		ID:   "id",
		Desc: "desc",
		Items: []PlateauFeatureItemDatum{
			{
				Data: []string{
					"https://example.com/11111_bar-shi_city_2023_citygml_1_op_gen_99_mvt_lod0.zip",
				},
				Desc:  "desc!",
				Group: "group",
			},
		},
		Dic: `{
			"gen" : [
				{
					"code" : "99",
					"description" : "GEN"
				}
			]
		}`,
	}

	expected := []*plateauapi.PlateauDataset{
		{
			ID:                 plateauapi.NewID("11111_gen_99", plateauapi.TypeDataset),
			Name:               "汎用都市オブジェクトモデル GEN（bar市）",
			Subname:            lo.ToPtr("GEN"),
			Subcode:            lo.ToPtr("99"),
			Description:        lo.ToPtr("desc!"),
			Year:               2023,
			RegisterationYear:  2023,
			OpenDataURL:        lo.ToPtr("open!"),
			PrefectureID:       lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
			PrefectureCode:     lo.ToPtr(plateauapi.AreaCode("11")),
			CityID:             lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
			CityCode:           lo.ToPtr(plateauapi.AreaCode("11111")),
			TypeID:             plateauapi.NewID("gen", plateauapi.TypeDatasetType),
			TypeCode:           "gen",
			PlateauSpecMinorID: plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
			Ar:                 true,
			Admin: &plateauapi.Admin{
				Stage: string(stageBeta),
			},
			Groups: []string{"group"},
			Items: []*plateauapi.PlateauDatasetItem{
				{
					ID:       plateauapi.NewID("11111_gen_99", plateauapi.TypeDatasetItem),
					Format:   plateauapi.DatasetFormatMvt,
					Name:     "GEN LOD0",
					URL:      "https://example.com/11111_bar-shi_city_2023_citygml_1_op_gen_99_mvt_lod0/{z}/{x}/{y}.mvt",
					Lod:      lo.ToPtr(0),
					Crs:      lo.ToPtr(plateauapi.CrsJgd2011),
					Layers:   []string{"gen_99"},
					ParentID: plateauapi.NewID("11111_gen_99", plateauapi.TypeDataset),
				},
			},
		},
	}

	area := &areaContext{
		Pref: &plateauapi.Prefecture{},
		City: &plateauapi.City{
			Name: "bar市",
			Code: "11111",
		},
		PrefID:   lo.ToPtr(plateauapi.NewID("11", plateauapi.TypePrefecture)),
		CityID:   lo.ToPtr(plateauapi.NewID("11111", plateauapi.TypeCity)),
		PrefCode: lo.ToPtr(plateauapi.AreaCode("11")),
		CityCode: lo.ToPtr(plateauapi.AreaCode("11111")),
		CityItem: &CityItem{
			Year:        "2023年",
			OpenDataURL: "open!",
			PlateauDataStatus: &cms.Tag{
				Name: string(ManagementStatusReady),
			},
		},
	}

	dts := &plateauapi.PlateauDatasetType{
		ID:   plateauapi.NewID("gen", plateauapi.TypeDatasetType),
		Code: "gen",
		Name: "汎用都市オブジェクトモデル",
	}

	spec := &plateauapi.PlateauSpecMinor{
		ID:           plateauapi.NewID("3.2", plateauapi.TypePlateauSpec),
		Name:         "第3.2版",
		MajorVersion: 3,
		Version:      "3.2",
		Year:         2023,
		ParentID:     plateauapi.NewID("3", plateauapi.TypePlateauSpec),
	}

	layerNames := LayerNames{
		Prefix: "gen",
	}

	opts := ToPlateauDatasetsOptions{
		Area:        area,
		Spec:        spec,
		DatasetType: dts,
		LayerNames:  layerNames,
		FeatureType: &FeatureType{
			HideLOD: true,
		},
		Year: 2023,
	}
	res, warning := item.toDatasets(opts)
	assert.Nil(t, warning)
	assert.Equal(t, expected, res)
}
