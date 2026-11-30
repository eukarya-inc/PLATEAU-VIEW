package preparegspatialjp

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestIncludeInPlateau(t *testing.T) {
	const (
		bldg2011 = "https://example.com/13101_chiyoda-ku_city_2025_citygml_1_op_bldg_3dtiles_lod2.zip"
		bldg2024 = "https://example.com/13101_chiyoda-ku_city_2025_citygml_1_op_bldg_3dtiles_lod2_full_jgd2024.zip"
		tran2011 = "https://example.com/13101_chiyoda-ku_city_2025_citygml_1_op_tran_mvt_lod1.zip"
		tran2024 = "https://example.com/13101_chiyoda-ku_city_2025_citygml_1_op_tran_mvt_lod1_jgd2024.zip"
		brid2011 = "https://example.com/13101_chiyoda-ku_city_2025_citygml_1_op_brid_dm_geometric_attributes.zip"
		brid2024 = "https://example.com/13101_chiyoda-ku_city_2025_citygml_1_op_brid_dm_geometric_attributes_jgd2024.zip"
	)

	assert.True(t, includeInPlateau(bldg2011, false))
	assert.False(t, includeInPlateau(bldg2024, false))
	assert.True(t, includeInPlateau(tran2011, false))
	assert.False(t, includeInPlateau(tran2024, false))
	assert.True(t, includeInPlateau(brid2011, false))
	assert.False(t, includeInPlateau(brid2024, false))

	assert.False(t, includeInPlateau(bldg2011, true))
	assert.True(t, includeInPlateau(bldg2024, true))
	// MVT without the JGD2024 suffix is JGD2011, as 3D Tiles is
	assert.False(t, includeInPlateau(tran2011, true))
	assert.True(t, includeInPlateau(tran2024, true))
	assert.False(t, includeInPlateau(brid2011, true))
	assert.True(t, includeInPlateau(brid2024, true))
}

func TestHasJGD2024Data(t *testing.T) {
	m := MergeContext{
		FeatureTypes: []string{"bldg", "tran"},
		AllFeatureItems: map[string]FeatureItem{
			"bldg": {Data: []string{"https://example.com/x_bldg_3dtiles_lod2.zip"}},
			"tran": {Data: []string{"https://example.com/x_tran_mvt_lod1.zip"}},
		},
	}
	assert.False(t, hasJGD2024Data(m))

	m.AllFeatureItems["bldg"] = FeatureItem{Data: []string{"https://example.com/x_bldg_3dtiles_lod2.zip", "https://example.com/x_bldg_3dtiles_lod2_jgd2024.zip"}}
	assert.True(t, hasJGD2024Data(m))

	// JGD2024 MVT alone makes the JGD2024 zip too
	m.AllFeatureItems["bldg"] = FeatureItem{Data: []string{"https://example.com/x_bldg_3dtiles_lod2.zip"}}
	m.AllFeatureItems["tran"] = FeatureItem{Data: []string{"https://example.com/x_tran_mvt_lod1.zip", "https://example.com/x_tran_mvt_lod1_jgd2024.zip"}}
	assert.True(t, hasJGD2024Data(m))
}
