package datacatalogv3

import (
	"testing"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/plateauapi"
	"github.com/samber/lo"
	"github.com/stretchr/testify/assert"
)

// An area item keeps the JGD2011 MVT and its JGD2024 version in one group.
func TestPlateauDatasetSeedsFrom_AreaJGD2024(t *testing.T) {
	const p = "https://example.com/11111_bar-shi_city_2025_citygml_1_op_area_Zone_mvt"
	item := &PlateauFeatureItem{
		Dic: `{"area":[{"name":"Zone","description":"区域"}]}`,
		Items: []PlateauFeatureItemDatum{
			{ID: "g", Key: "area_Zone", Data: []string{p + ".zip", p + "_lod1_jgd2024.zip"}, Desc: "説明"},
		},
	}
	opts := ToPlateauDatasetsOptions{
		Area:        &areaContext{CityItem: &CityItem{}, City: &plateauapi.City{Code: "11111"}, CityCode: lo.ToPtr(plateauapi.AreaCode("11111"))},
		DatasetType: &plateauapi.PlateauDatasetType{Code: "area", Name: "区域モデル"},
		FeatureType: &FeatureType{Code: "area"},
	}
	seeds, _ := plateauDatasetSeedsFrom(item, opts)
	assert.Len(t, seeds, 1)

	items, _ := plateauDatasetItemSeedFrom(seeds[0])
	assert.Equal(t, []string{"di_11111_area_Zone", "di_11111_area_Zone_jgd2024"}, lo.Map(items, func(s plateauDatasetItemSeed, _ int) string {
		return seedToDatasetItem(s, "11111_area_Zone", true).ID.String()
	}))
}
