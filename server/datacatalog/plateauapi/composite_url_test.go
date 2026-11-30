package plateauapi

import (
	"testing"

	"github.com/samber/lo"
	"github.com/stretchr/testify/assert"
)

func TestBuildPlateauItemDynamicURL_Variants(t *testing.T) {
	const host = "http://api.example.com"
	parent := &PlateauDataset{TypeCode: "bldg", Year: 2025, CityCode: lo.ToPtr(AreaCode("13101"))}

	item := &PlateauDatasetItem{Format: DatasetFormatCesium3dtiles, Lod: lo.ToPtr(2), Crs: lo.ToPtr(CrsJgd2011), AttributeSet: lo.ToPtr(AttributeSetDefault)}
	assert.Equal(t, host+"/datacatalog/3dtiles/13101-bldg-lod2-2025/tileset.json", BuildPlateauItemDynamicURL(host, item, parent, false))

	item = &PlateauDatasetItem{Format: DatasetFormatCesium3dtiles, Lod: lo.ToPtr(2), Texture: lo.ToPtr(TextureNone), Crs: lo.ToPtr(CrsJgd2024), AttributeSet: lo.ToPtr(AttributeSetFull)}
	assert.Equal(t, host+"/datacatalog/3dtiles/13101-bldg-lod2-notexture-full-jgd2024-2025/tileset.json", BuildPlateauItemDynamicURL(host, item, parent, false))
	assert.Equal(t, host+"/datacatalog/3dtiles/13101-bldg-lod2-notexture-full-jgd2024-latest/tileset.json", BuildPlateauItemDynamicURL(host, item, parent, true))

	item = &PlateauDatasetItem{Format: DatasetFormatMvt, Lod: lo.ToPtr(0), Crs: lo.ToPtr(CrsJgd2011)}
	assert.Equal(t, host+"/datacatalog/mvt/13101-bldg-lod0-2025/tilejson.json", BuildPlateauItemDynamicURL(host, item, parent, false))

	item = &PlateauDatasetItem{Format: DatasetFormatMvt, Lod: lo.ToPtr(0), Crs: lo.ToPtr(CrsJgd2024)}
	assert.Equal(t, host+"/datacatalog/mvt/13101-bldg-lod0-jgd2024-latest/tilejson.json", BuildPlateauItemDynamicURL(host, item, parent, true))
}
