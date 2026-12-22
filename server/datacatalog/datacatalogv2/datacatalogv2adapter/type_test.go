package datacatalogv2adapter

import (
	"testing"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/datacatalogv2"
	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/datacatalogv2/datacatalogutil"
	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/plateauapi"
	"github.com/samber/lo"
	"github.com/stretchr/testify/assert"
)

func TestDatasetIDFrom(t *testing.T) {
	assert.Equal(t, plateauapi.ID("d_01103_bldg"), datasetIDFrom(datacatalogv2.DataCatalogItem{
		ID:       "01100_sapporo-shi_01103_higashi-ku_bldg",
		WardCode: "01103",
		TypeEn:   "bldg",
		Family:   "plateau",
	}))
}

func TestGetSubName(t *testing.T) {
	assert.Equal(t, "名前", getSubName(datacatalogv2.DataCatalogItem{
		Type2: "名前",
	}))
	assert.Empty(t, getSubName(datacatalogv2.DataCatalogItem{
		Name: "名前（○○市）",
		Type: "名前",
	}))
	assert.Equal(t, "AAAA BBBB", getSubName(datacatalogv2.DataCatalogItem{
		Name: "名前 AAAA BBBB（○○市）",
		Type: "名前",
	}))
	assert.Equal(t, "名前 AAAA BBBB", getSubName(datacatalogv2.DataCatalogItem{
		Name: "名前 AAAA BBBB（○○市）",
	}))
}

func TestGetSubCode(t *testing.T) {
	assert.Equal(t, "name", getSubCode(datacatalogv2.DataCatalogItem{
		Type2En: "name",
	}))
	assert.Empty(t, getSubCode(datacatalogv2.DataCatalogItem{
		ID:     "11111_hoge-shi_bldg",
		TypeEn: "bldg",
	}))
	assert.Equal(t, "aaaa_bbbb", getSubCode(datacatalogv2.DataCatalogItem{
		ID:     "11111_hoge-shi_urf_aaaa_bbbb",
		TypeEn: "urf",
	}))
	assert.Equal(t, "aaaa_bbbb", getSubCode(datacatalogv2.DataCatalogItem{
		ID:     "11111_hoge-shi_fld_aaaa_bbbb_l1",
		TypeEn: "fld",
	}))
	assert.Equal(t, "aaaa_bbbb", getSubCode(datacatalogv2.DataCatalogItem{
		ID:     "11111_hoge-shi_fld_aaaa_bbbb_l2",
		TypeEn: "fld",
	}))
}

func TestGenericDatasetFrom_JGD2024(t *testing.T) {
	j2011, j2024 := lo.ToPtr(plateauapi.CrsJgd2011), lo.ToPtr(plateauapi.CrsJgd2024)
	ids := func(items []*plateauapi.GenericDatasetItem) []string {
		return lo.Map(items, func(i *plateauapi.GenericDatasetItem, _ int) string { return i.ID.String() })
	}

	// a datum without a JGD2024 version is as before: one item with no CRS
	d := genericDatasetFrom(datacatalogv2.DataCatalogItem{
		ID:     "id",
		Family: "generic",
		Type:   "ユースケース",
		Format: "3dtiles",
		URL:    "https://example.com/a/tileset.json",
	})
	assert.Equal(t, []*plateauapi.GenericDatasetItem{
		{ID: "di_id:0", Name: "ユースケース", URL: "https://example.com/a/tileset.json", Format: plateauapi.DatasetFormatCesium3dtiles, ParentID: d.ID},
	}, d.Items)

	// both versions: the same choice in two CRSs
	d = genericDatasetFrom(datacatalogv2.DataCatalogItem{
		ID:         "id",
		Family:     "generic",
		Type:       "ユースケース",
		Format:     "3dtiles",
		URL:        "https://example.com/a/tileset.json",
		URLJGD2024: "https://example.com/a_2024/tileset.json",
	})
	assert.Equal(t, []*plateauapi.GenericDatasetItem{
		{ID: "di_id:0", Name: "ユースケース", URL: "https://example.com/a/tileset.json", Format: plateauapi.DatasetFormatCesium3dtiles, Crs: j2011, ParentID: d.ID},
		{ID: "di_id:0_jgd2024", Name: "ユースケース", URL: "https://example.com/a_2024/tileset.json", Format: plateauapi.DatasetFormatCesium3dtiles, Crs: j2024, ParentID: d.ID},
	}, d.Items)
	assert.Equal(t, []string{"di_id:0"}, ids(plateauapi.FilterGenericDatasetItems(d.Items, nil)))
	assert.Equal(t, []string{"di_id:0_jgd2024"}, ids(plateauapi.FilterGenericDatasetItems(d.Items, j2024)))

	// only the JGD2024 version
	d = genericDatasetFrom(datacatalogv2.DataCatalogItem{
		ID:         "id",
		Family:     "generic",
		Type:       "ユースケース",
		Format:     "czml",
		URLJGD2024: "https://example.com/a_2024.czml",
	})
	assert.Equal(t, []*plateauapi.GenericDatasetItem{
		{ID: "di_id:0_jgd2024", Name: "ユースケース", URL: "https://example.com/a_2024.czml", Format: plateauapi.DatasetFormatCzml, Crs: j2024, ParentID: d.ID},
	}, d.Items)

	// the data in config: the index in the ID is the index of the datum, whether or not the
	// data before it has a JGD2024 version, and config comes before the URL of the item
	d = genericDatasetFrom(datacatalogv2.DataCatalogItem{
		ID:         "id",
		Family:     "generic",
		Type:       "ユースケース",
		Format:     "czml",
		URL:        "https://example.com/unused.czml",
		URLJGD2024: "https://example.com/unused_2024.czml",
		Config: &datacatalogutil.DataCatalogItemConfig{Data: []datacatalogutil.DataCatalogItemConfigItem{
			{Name: "a", URL: "https://example.com/a", URLJGD2024: "https://example.com/a_2024", Type: "3dtiles"},
			{Name: "b", URL: "https://example.com/b.czml", Type: "czml"},
			{Name: "c", URL: "https://example.com/c", URLJGD2024: "https://example.com/c_2024", Type: "mvt", Layers: []string{"l"}},
		}},
	})
	assert.Equal(t, []string{"di_id:0", "di_id:0_jgd2024", "di_id:1", "di_id:2", "di_id:2_jgd2024"}, ids(d.Items))
	assert.Equal(t, []string{"di_id:0", "di_id:1", "di_id:2"}, ids(plateauapi.FilterGenericDatasetItems(d.Items, nil)))
	assert.Equal(t, []string{"di_id:0_jgd2024", "di_id:1", "di_id:2_jgd2024"}, ids(plateauapi.FilterGenericDatasetItems(d.Items, j2024)))
	assert.Equal(t, []string{"l"}, d.Items[4].Layers)
	assert.Nil(t, d.Items[2].Crs)

	// a datum in config that has only the JGD2024 version
	d = genericDatasetFrom(datacatalogv2.DataCatalogItem{
		ID:     "id",
		Family: "generic",
		Config: &datacatalogutil.DataCatalogItemConfig{Data: []datacatalogutil.DataCatalogItemConfigItem{
			{Name: "a", URL: "https://example.com/a.czml", Type: "czml"},
			{Name: "b", URLJGD2024: "https://example.com/b_2024.czml", Type: "czml"},
		}},
	})
	assert.Equal(t, []string{"di_id:0", "di_id:1_jgd2024"}, ids(d.Items))
	assert.Equal(t, []string{"di_id:0"}, ids(plateauapi.FilterGenericDatasetItems(d.Items, nil)))
}
