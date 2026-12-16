package datacatalogv3

import (
	"testing"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/plateauapi"
	"github.com/samber/lo"
	"github.com/stretchr/testify/assert"
)

func TestPlateauDatasetItemSeedFrom_Variants(t *testing.T) {
	urls := []string{
		"https://example.com/11111_bar-shi_city_2025_citygml_1_op_bldg_3dtiles_lod2.zip",
		"https://example.com/11111_bar-shi_city_2025_citygml_1_op_bldg_3dtiles_lod2_full.zip",
		// an unreadable name is skipped without dropping the assets after it
		"https://example.com/11111_bar-shi_city_2025_citygml_1_op_bldg_unknown.zip",
		"https://example.com/11111_bar-shi_city_2025_citygml_1_op_bldg_3dtiles_lod2_no_texture_jgd2024.zip",
		"https://example.com/11111_bar-shi_city_2025_citygml_1_op_bldg_3dtiles_lod2_no_texture_full_jgd2024.zip",
		"https://example.com/11111_bar-shi_city_2025_citygml_1_op_bldg_mvt_lod0.zip",
		"https://example.com/11111_bar-shi_city_2025_citygml_1_op_bldg_mvt_lod0_jgd2024.zip",
	}
	seed := plateauDatasetSeed{
		AssetURLs:   urls,
		Assets:      ParseAssetUrls(urls),
		TargetArea:  &plateauapi.City{Code: "11111"},
		DatasetType: &plateauapi.PlateauDatasetType{Code: "bldg", Name: "建築物モデル"},
		Year:        2025,
	}

	seeds, warning := plateauDatasetItemSeedFrom(seed)
	assert.Contains(t, warning, "plateau 11111 bldg[2]: invalid asset name ex: 11111_bar-shi_city_2025_citygml_1_op_bldg_unknown")

	items := lo.Map(seeds, func(s plateauDatasetItemSeed, _ int) *plateauapi.PlateauDatasetItem {
		return seedToDatasetItem(s, "11111_bldg", true)
	})

	type got struct {
		ID           string
		Name         string
		Crs          *plateauapi.Crs
		AttributeSet *plateauapi.AttributeSet
	}
	assert.Equal(t, []got{
		{"di_11111_bldg_lod2", "LOD2", lo.ToPtr(plateauapi.CrsJgd2011), lo.ToPtr(plateauapi.AttributeSetDefault)},
		{"di_11111_bldg_lod2_full", "LOD2（全ての属性）", lo.ToPtr(plateauapi.CrsJgd2011), lo.ToPtr(plateauapi.AttributeSetFull)},
		{"di_11111_bldg_lod2_no_texture_jgd2024", "LOD2（テクスチャなし）", lo.ToPtr(plateauapi.CrsJgd2024), lo.ToPtr(plateauapi.AttributeSetDefault)},
		{"di_11111_bldg_lod2_no_texture_jgd2024_full", "LOD2（テクスチャなし・全ての属性）", lo.ToPtr(plateauapi.CrsJgd2024), lo.ToPtr(plateauapi.AttributeSetFull)},
		// MVT has a CRS as 3D Tiles does
		{"di_11111_bldg_lod0", "LOD0", lo.ToPtr(plateauapi.CrsJgd2011), nil},
		{"di_11111_bldg_lod0_jgd2024", "LOD0", lo.ToPtr(plateauapi.CrsJgd2024), nil},
	}, lo.Map(items, func(i *plateauapi.PlateauDatasetItem, _ int) got {
		return got{i.ID.String(), i.Name, i.Crs, i.AttributeSet}
	}))

	// by default, the JGD2011 3D Tiles of every attribute set and the JGD2011 MVT are returned
	assert.Equal(t, []string{"di_11111_bldg_lod2", "di_11111_bldg_lod2_full", "di_11111_bldg_lod0"}, itemIDs(plateauapi.FilterPlateauDatasetItems(items, nil, nil)))
	// JGD2024 gives the JGD2024 3D Tiles and MVT only
	assert.Equal(t, []string{"di_11111_bldg_lod2_no_texture_jgd2024", "di_11111_bldg_lod2_no_texture_jgd2024_full", "di_11111_bldg_lod0_jgd2024"}, itemIDs(plateauapi.FilterPlateauDatasetItems(items, lo.ToPtr(plateauapi.CrsJgd2024), nil)))
	// a list that shows the data once leaves out the full item paired with a default one
	assert.Equal(t, []string{"di_11111_bldg_lod2", "di_11111_bldg_lod0"}, itemIDs(plateauapi.DefaultPlateauDatasetItems(items)))
}

func itemIDs(items []*plateauapi.PlateauDatasetItem) []string {
	return lo.Map(items, func(i *plateauapi.PlateauDatasetItem, _ int) string { return i.ID.String() })
}

// A JGD2024 MVT named with a LOD is the JGD2024 version of the JGD2011 MVT named without one.
func TestPlateauDatasetItemSeedFrom_JGD2024LOD(t *testing.T) {
	run := func(urls ...string) []string {
		seed := plateauDatasetSeed{
			AssetURLs:   urls,
			Assets:      ParseAssetUrls(urls),
			TargetArea:  &plateauapi.City{Code: "11111"},
			DatasetType: &plateauapi.PlateauDatasetType{Code: "luse", Name: "土地利用モデル"},
			Year:        2025,
		}
		seeds, _ := plateauDatasetItemSeedFrom(seed)
		return lo.Map(seeds, func(s plateauDatasetItemSeed, _ int) string {
			i := seedToDatasetItem(s, "11111_luse", true)
			return i.ID.String() + " " + i.Name
		})
	}
	const p = "https://example.com/11111_bar-shi_city_2025_citygml_1_op_luse_mvt"

	// the JGD2011 item, whose ID is already public, decides
	assert.Equal(t, []string{
		"di_11111_luse 土地利用モデル",
		"di_11111_luse_jgd2024 土地利用モデル",
	}, run(p+".zip", p+"_lod1_jgd2024.zip"))

	// nothing changes when the JGD2011 item has the LOD, or when there is no JGD2011 item
	assert.Equal(t, []string{
		"di_11111_luse_lod1 LOD1",
		"di_11111_luse_lod1_jgd2024 LOD1",
	}, run(p+"_lod1.zip", p+"_lod1_jgd2024.zip"))
	assert.Equal(t, []string{"di_11111_luse_lod1_jgd2024 LOD1"}, run(p+"_lod1_jgd2024.zip"))
	assert.Equal(t, []string{
		"di_11111_luse 土地利用モデル",
		"di_11111_luse_lod1 LOD1",
		"di_11111_luse_lod1_jgd2024 LOD1",
	}, run(p+".zip", p+"_lod1.zip", p+"_lod1_jgd2024.zip"))

	// JGD2024 items of two LODs are not given the same ID
	assert.Equal(t, []string{
		"di_11111_luse 土地利用モデル",
		"di_11111_luse_lod1_jgd2024 LOD1",
		"di_11111_luse_lod2_jgd2024 LOD2",
	}, run(p+".zip", p+"_lod1_jgd2024.zip", p+"_lod2_jgd2024.zip"))
}

// The assets of another CRS can be in a new group of the item, before the group that has the
// name and the description of the dataset.
func TestPlateauDatasetSeedsFrom_SplitGroups(t *testing.T) {
	const p = "https://example.com/11111_bar-shi_city_2025_citygml_1_op_urf_UseDistrict_mvt"
	item := &PlateauFeatureItem{
		Dic: `{"urf":[{"name":"UseDistrict","description":"用途地域"}]}`,
		Items: []PlateauFeatureItemDatum{
			{ID: "new", Key: "urf_UseDistrict_mvt", Data: []string{p + "_lod1_jgd2024.zip"}},
			{ID: "old", Key: "urf_UseDistrict", Data: []string{p + ".zip"}, Name: "用途地域（名前）", Desc: "説明", Group: "グループ"},
		},
	}
	opts := ToPlateauDatasetsOptions{
		Area:        &areaContext{CityItem: &CityItem{}, City: &plateauapi.City{Code: "11111"}, CityCode: lo.ToPtr(plateauapi.AreaCode("11111"))},
		DatasetType: &plateauapi.PlateauDatasetType{Code: "urf", Name: "都市計画決定情報モデル"},
		FeatureType: &FeatureType{Code: "urf"},
	}
	seeds, _ := plateauDatasetSeedsFrom(item, opts)
	assert.Len(t, seeds, 1)
	assert.Equal(t, "説明", seeds[0].Desc)
	assert.Equal(t, []string{"グループ"}, seeds[0].Groups)
	assert.Equal(t, "用途地域（名前）", seeds[0].Subname)
	assert.Len(t, seeds[0].AssetURLs, 2)

	// what the first group has is kept, and interior assets, which are another dataset, do not
	// give theirs to the others
	const q = "https://example.com/11111_bar-shi_city_2025_citygml_1_op_urf_UseDistrict_3dtiles"
	item.Items = []PlateauFeatureItemDatum{
		{ID: "a", Data: []string{q + "_lod2.zip"}, Desc: "first"},
		{ID: "b", Data: []string{q + "_lod2_jgd2024.zip"}, Desc: "second", Name: "名前"},
		{ID: "c", Data: []string{q + "_lod4_interior.zip"}, Desc: "interior", Group: "屋内"},
	}
	seeds, _ = plateauDatasetSeedsFrom(item, opts)
	assert.Len(t, seeds, 2)
	assert.Equal(t, "first", seeds[0].Desc)
	assert.Equal(t, "名前", seeds[0].Subname)
	assert.Empty(t, seeds[0].Groups)
}
