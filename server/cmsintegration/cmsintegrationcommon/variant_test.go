package cmsintegrationcommon

import (
	"context"
	"fmt"
	"testing"

	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/stretchr/testify/assert"
)

func TestIsJGD2024Asset(t *testing.T) {
	assert.True(t, IsJGD2024Asset("13101_chiyoda-ku_city_2025_citygml_1_op_bldg_3dtiles_lod2_jgd2024.zip"))
	assert.True(t, IsJGD2024Asset("https://example.com/assets/a/13101_chiyoda-ku_city_2025_citygml_1_op_bldg_3dtiles_lod2_full_jgd2024.zip"))
	assert.True(t, IsJGD2024Asset("13101_chiyoda-ku_city_2025_citygml_1_op_bldg_3dtiles_lod2_jgd2024_full"))
	assert.False(t, IsJGD2024Asset("13101_chiyoda-ku_city_2025_citygml_1_op_bldg_3dtiles_lod2_full.zip"))
	assert.False(t, IsJGD2024Asset("https://example.com/13101_chiyoda-ku_city_2025_citygml_1_op_bldg_3dtiles_lod2.zip"))
}

func TestAssetsWithoutJGD2024(t *testing.T) {
	const (
		t2011     = "https://example.com/x_tran_3dtiles_lod1.zip"
		t2011full = "https://example.com/x_tran_3dtiles_lod1_full.zip"
		t2024full = "https://example.com/x_tran_3dtiles_lod1_full_jgd2024.zip"
		m2011     = "https://example.com/x_tran_mvt_lod1.zip"
		m2024     = "https://example.com/x_tran_mvt_lod1_jgd2024.zip"
	)
	// the 3D Tiles were converted before MVT got a JGD2024 version
	assert.Equal(t, []string{m2011}, AssetsWithoutJGD2024([]string{t2011, t2011full, t2024full, m2011}))
	assert.Empty(t, AssetsWithoutJGD2024([]string{t2011, t2011full, t2024full, m2011, m2024}))
	assert.Equal(t, []string{t2011, m2011}, AssetsWithoutJGD2024([]string{t2011, m2011}))
	assert.Empty(t, AssetsWithoutJGD2024(nil))

	// an older asset named without "_op" and its JGD2024 version named with it
	const (
		old2011 = "https://example.com/03202_miyako-shi_city_2025_citygml_1_tran_mvt_lod1.zip"
		op2024  = "https://example.com/03202_miyako-shi_city_2025_citygml_1_op_tran_mvt_lod1_jgd2024.zip"
		op2011  = "https://example.com/03202_miyako-shi_city_2025_citygml_1_op_tran_3dtiles_lod3.zip"
	)
	assert.Empty(t, AssetsWithoutJGD2024([]string{old2011, op2024}))
	assert.Equal(t, []string{op2011}, AssetsWithoutJGD2024([]string{old2011, op2024, op2011}))

	// an older asset of another year, and one named without a LOD
	const (
		year2011  = "03202_miyako-shi_city_2024_citygml_1_op_lsld_mvt.zip"
		year2024  = "03202_miyako-shi_city_2025_citygml_1_op_lsld_mvt_jgd2024.zip"
		nolod2011 = "04100_sendai-shi_city_2024_citygml_1_op_urf_UseDistrict_mvt.zip"
		lod2024   = "04100_sendai-shi_city_2024_citygml_1_op_urf_UseDistrict_mvt_lod1_jgd2024.zip"
		other2011 = "04100_sendai-shi_city_2024_citygml_1_op_urf_HeightControlDistrict_mvt.zip"
		lod22011  = "04100_sendai-shi_city_2024_citygml_1_op_urf_UseDistrict_mvt_lod2.zip"
	)
	assert.Empty(t, AssetsWithoutJGD2024([]string{year2011, year2024}))
	assert.Empty(t, AssetsWithoutJGD2024([]string{nolod2011, lod2024}))
	// the JGD2024 version of one LOD is not that of another data or another LOD
	assert.Equal(t, []string{other2011, lod22011}, AssetsWithoutJGD2024([]string{nolod2011, lod2024, other2011, lod22011}))

	// the JGD2024 version belongs to the JGD2011 asset of its LOD when there is one
	const lod12011 = "04100_sendai-shi_city_2024_citygml_1_op_urf_UseDistrict_mvt_lod1.zip"
	assert.Equal(t, []string{nolod2011}, AssetsWithoutJGD2024([]string{nolod2011, lod12011, lod2024}))

	// the LOD is not always at the end of the name
	const (
		tex2011 = "x_city_2024_citygml_1_op_veg_3dtiles_no_texture.zip"
		tex2024 = "x_city_2024_citygml_1_op_veg_3dtiles_lod2_no_texture_jgd2024.zip"
		veg2011 = "x_city_2024_citygml_1_op_veg_3dtiles.zip"
	)
	assert.Empty(t, AssetsWithoutJGD2024([]string{tex2011, tex2024}))
	assert.Equal(t, []string{veg2011}, AssetsWithoutJGD2024([]string{tex2011, tex2024, veg2011}))
}

func TestMergeConvertedAssets(t *testing.T) {
	names := map[string]string{
		"a2011":     "x_bldg_3dtiles_lod2.zip",
		"a2011full": "x_bldg_3dtiles_lod2_full.zip",
		"a2024":     "x_bldg_3dtiles_lod2_jgd2024.zip",
		"n2011":     "https://example.com/x_bldg_3dtiles_lod2.zip",
		"n2024":     "https://example.com/x_bldg_3dtiles_lod2_jgd2024.zip",
		"n2024full": "https://example.com/x_bldg_3dtiles_lod2_full_jgd2024.zip",
	}

	res, err := MergeConvertedAssets([]string{"a2011", "a2011full", "a2024"}, []string{"n2024", "n2024full"}, names)
	assert.NoError(t, err)
	assert.Equal(t, []string{"a2011", "a2011full", "n2024", "n2024full"}, res)

	res, err = MergeConvertedAssets([]string{"a2011", "a2011full", "a2024"}, []string{"n2011"}, names)
	assert.NoError(t, err)
	assert.Equal(t, []string{"a2024", "n2011"}, res)

	_, err = MergeConvertedAssets(nil, []string{"n2011", "n2024"}, names)
	assert.ErrorContains(t, err, "mix JGD2011 and JGD2024")

	// an existing asset that no longer exists in CMS is removed
	res, err = MergeConvertedAssets([]string{"deleted", "a2024"}, []string{"n2011"}, names)
	assert.NoError(t, err)
	assert.Equal(t, []string{"a2024", "n2011"}, res)

	_, err = MergeConvertedAssets(nil, []string{"unknown"}, names)
	assert.ErrorContains(t, err, "unknown asset name: unknown")
}

func TestMergeConvertedAssets_MVT(t *testing.T) {
	// tran has 3D Tiles and MVT in one field. MVT has the `_jgd2024` suffix like 3D Tiles,
	// and the JGD2011 and JGD2024 versions are kept side by side.
	names := map[string]string{
		"t2011":  "x_tran_3dtiles_lod1.zip",
		"t2024":  "x_tran_3dtiles_lod1_jgd2024.zip",
		"m2011":  "x_tran_mvt_lod1.zip",
		"m2024":  "x_tran_mvt_lod1_jgd2024.zip",
		"n2011":  "https://example.com/x_tran_3dtiles_lod1.zip",
		"n2024":  "https://example.com/x_tran_3dtiles_lod1_jgd2024.zip",
		"nm2011": "https://example.com/x_tran_mvt_lod1.zip",
		"nm2024": "https://example.com/x_tran_mvt_lod1_jgd2024.zip",
	}

	// a JGD2024 conversion keeps the JGD2011 3D Tiles and MVT
	res, err := MergeConvertedAssets([]string{"t2011", "m2011", "t2024", "m2024"}, []string{"n2024", "nm2024"}, names)
	assert.NoError(t, err)
	assert.Equal(t, []string{"m2011", "n2024", "nm2024", "t2011"}, res)

	// a JGD2011 conversion keeps the JGD2024 3D Tiles and MVT
	res, err = MergeConvertedAssets([]string{"t2011", "m2011", "t2024", "m2024"}, []string{"n2011", "nm2011"}, names)
	assert.NoError(t, err)
	assert.Equal(t, []string{"m2024", "n2011", "nm2011", "t2024"}, res)

	// a JGD2024 conversion of MVT only replaces the JGD2024 MVT, and keeps the JGD2024 3D Tiles
	res, err = MergeConvertedAssets([]string{"t2011", "m2011", "t2024", "m2024"}, []string{"nm2024"}, names)
	assert.NoError(t, err)
	assert.Equal(t, []string{"m2011", "nm2024", "t2011", "t2024"}, res)

	// a conversion without MVT keeps the MVT of the same CRS
	res, err = MergeConvertedAssets([]string{"t2011", "m2011", "t2024", "m2024"}, []string{"n2011"}, names)
	assert.NoError(t, err)
	assert.Equal(t, []string{"m2011", "m2024", "n2011", "t2024"}, res)
	res, err = MergeConvertedAssets([]string{"t2011", "m2011", "t2024", "m2024"}, []string{"n2024"}, names)
	assert.NoError(t, err)
	assert.Equal(t, []string{"m2011", "m2024", "n2024", "t2011"}, res)

	// MVT without the suffix is JGD2011, so it is a mix with JGD2024 3D Tiles
	_, err = MergeConvertedAssets(nil, []string{"n2024", "nm2011"}, names)
	assert.ErrorContains(t, err, "mix JGD2011 and JGD2024")
	_, err = MergeConvertedAssets(nil, []string{"nm2011", "nm2024"}, names)
	assert.ErrorContains(t, err, "mix JGD2011 and JGD2024")
}

func TestMergeConvertedItems_MVT(t *testing.T) {
	names := map[string]string{
		"t2011":  "x_veg_PlantCover_3dtiles_lod1.zip",
		"m2011":  "x_veg_PlantCover_mvt_lod1.zip",
		"n2024":  "x_veg_PlantCover_3dtiles_lod1_jgd2024.zip",
		"nm2024": "x_veg_PlantCover_mvt_lod1_jgd2024.zip",
	}
	existing := []FeatureItemDatum{
		{ID: "i3", Key: "veg_PlantCover_3dtiles", Data: []string{"t2011"}},
		{ID: "im", Key: "veg_PlantCover_mvt", Data: []string{"m2011"}},
	}

	res, err := MergeConvertedItems(existing, map[string][]string{
		"veg_PlantCover_3dtiles": {"n2024"},
		"veg_PlantCover_mvt":     {"nm2024"},
	}, []string{"veg_PlantCover_3dtiles", "veg_PlantCover_mvt"}, names, func() string { return "new" })
	assert.NoError(t, err)
	assert.Equal(t, []FeatureItemDatum{
		{ID: "i3", Key: "veg_PlantCover_3dtiles", Data: []string{"n2024", "t2011"}},
		{ID: "im", Key: "veg_PlantCover_mvt", Data: []string{"m2011", "nm2024"}},
	}, res)
}

func TestMergeConvertedItems(t *testing.T) {
	names := map[string]string{
		"a2011": "x_fld_natl_a_3dtiles_l1.zip",
		"a2024": "x_fld_natl_a_3dtiles_l1_jgd2024.zip",
		"b2011": "x_fld_natl_b_3dtiles_l1.zip",
		"n2024": "x_fld_natl_a_3dtiles_l1_jgd2024.zip",
		"m2024": "x_fld_natl_c_3dtiles_l1_jgd2024.zip",
	}
	existing := []FeatureItemDatum{
		{ID: "ia", Key: "a", Data: []string{"a2011", "a2024"}, Name: "name"},
		{ID: "ib", Key: "b", Data: []string{"b2011"}},
	}

	res, err := MergeConvertedItems(existing, map[string][]string{"a": {"n2024"}, "c": {"m2024"}}, []string{"a", "c"}, names, func() string { return "new" })
	assert.NoError(t, err)
	assert.Equal(t, []FeatureItemDatum{
		{ID: "ia", Key: "a", Data: []string{"a2011", "n2024"}},
		{ID: "new", Key: "c", Data: []string{"m2024"}},
		// the JGD2011 group that the JGD2024 conversion did not output is kept
		{ID: "ib", Key: "b", Data: []string{"b2011"}},
	}, res)

	// a JGD2011 conversion replaces every JGD2011 asset, and a group left empty is removed
	res, err = MergeConvertedItems([]FeatureItemDatum{{ID: "ib", Key: "b", Data: []string{"b2011"}}}, map[string][]string{"a": {"a2011"}}, []string{"a"}, names, func() string { return "new" })
	assert.NoError(t, err)
	assert.Equal(t, []FeatureItemDatum{{ID: "new", Key: "a", Data: []string{"a2011"}}}, res)
}

func TestAssetNames(t *testing.T) {
	c := &CMSMock{
		MockAsset: func(ctx context.Context, id string) (*cms.Asset, error) {
			switch id {
			case "a":
				return &cms.Asset{ID: id, Name: "a.zip"}, nil
			case "b":
				return &cms.Asset{ID: id, URL: "https://example.com/b.zip"}, nil
			}
			return nil, fmt.Errorf("failed to get an asset: %w", cms.ErrNotFound)
		},
	}

	names, err := AssetNames(context.Background(), c, []string{"a", "b", "deleted", "a", ""})
	assert.NoError(t, err)
	assert.Equal(t, map[string]string{"a": "a.zip", "b": "https://example.com/b.zip"}, names)
}

func TestConvertedCRS(t *testing.T) {
	names := map[string]string{
		"a": "13100_bldg_lod1_3dtiles.zip",
		"b": "13100_bldg_lod1_3dtiles_jgd2024.zip",
		"m": "13100_tran_mvt.zip",
		"n": "13100_tran_mvt_jgd2024.zip",
	}
	crs, err := ConvertedCRS([]string{"a", "m"}, names)
	assert.NoError(t, err)
	assert.Equal(t, CRSJGD2011, crs)
	crs, err = ConvertedCRS([]string{"b", "n"}, names)
	assert.NoError(t, err)
	assert.Equal(t, CRSJGD2024, crs)
	// MVT has a CRS as 3D Tiles does
	crs, err = ConvertedCRS([]string{"m"}, names)
	assert.NoError(t, err)
	assert.Equal(t, CRSJGD2011, crs)
	crs, err = ConvertedCRS([]string{"n"}, names)
	assert.NoError(t, err)
	assert.Equal(t, CRSJGD2024, crs)
	_, err = ConvertedCRS([]string{"b", "m"}, names)
	assert.ErrorContains(t, err, "mix JGD2011 and JGD2024")
	crs, err = ConvertedCRS(nil, names)
	assert.NoError(t, err)
	assert.Equal(t, CRS(""), crs)

	c, ok := ParseCRS(" jgd2024 ")
	assert.True(t, ok)
	assert.Equal(t, CRSJGD2024, c)
	_, ok = ParseCRS("EPSG:6697")
	assert.False(t, ok)
}

func TestConvertedAssetsGoToGroups(t *testing.T) {
	withAssets := []FeatureItemDatum{{ID: "g", Key: "area_Zone", Data: []string{"a"}, Desc: "desc"}}
	withoutAssets := []FeatureItemDatum{{ID: "g", Key: "area_Zone", Desc: "desc"}}

	// the setting decides for an item with no assets in groups
	assert.True(t, ConvertedAssetsGoToGroups(true, nil))
	assert.False(t, ConvertedAssetsGoToGroups(false, nil))
	assert.True(t, ConvertedAssetsGoToGroups(true, withoutAssets))
	assert.False(t, ConvertedAssetsGoToGroups(false, withoutAssets))

	// an item that keeps assets in groups gets them there even with the setting off
	assert.True(t, ConvertedAssetsGoToGroups(false, withAssets))
	assert.True(t, ConvertedAssetsGoToGroups(true, withAssets))
}
