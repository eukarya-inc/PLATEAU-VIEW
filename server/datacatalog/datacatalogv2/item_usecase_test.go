package datacatalogv2

import (
	"encoding/json"
	"testing"

	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/stretchr/testify/assert"
)

func TestUsecaseItem_DataCatalogs(t *testing.T) {
	assert.Equal(t, []DataCatalogItem{{
		ID:       "id",
		Type:     "ユースケース",
		TypeEn:   "usecase",
		URL:      "url",
		Year:     2023,
		RootType: true,
		Category: "aaa",
		City:     "city",
		Ward:     "ward",
		Family:   "generic",
		Edition:  "2022",
	}}, UsecaseItem{
		ID:       "id",
		DataURL:  "url2",
		CityName: "city",
		WardName: "ward",
		Data: &cms.PublicAsset{
			Asset: cms.Asset{
				URL: "url",
			},
		},
		Year:     "2023年度",
		Category: "aaa",
	}.DataCatalogs())

	assert.Equal(t, []DataCatalogItem{{
		ID:       "id",
		Type:     "あああ",
		TypeEn:   "あああ",
		RootType: true,
		Category: "ユースケース",
		City:     "city",
		Family:   "generic",
		Edition:  "2022",
	}}, UsecaseItem{
		ID:       "id",
		Type:     "あああ",
		CityName: "city",
	}.DataCatalogs())

	assert.Equal(t, []DataCatalogItem{{
		ID:       "id",
		Type:     "あああ",
		TypeEn:   "aaa",
		RootType: true,
		Category: "cat",
		City:     "city",
		Family:   "generic",
		Edition:  "2022",
	}}, UsecaseItem{
		ID:       "id",
		Type:     "あああ",
		TypeEn:   "aaa",
		CityName: "city",
		Category: "cat",
	}.DataCatalogs())

	assert.Equal(t, []DataCatalogItem{{
		ID:            "id",
		Type:          "フォルダ",
		TypeEn:        "folder",
		Name:          "name",
		Pref:          "大阪府",
		PrefCode:      "27",
		Family:        "generic",
		Edition:       "2022",
		CityAdmin:     "大阪市",
		CityCodeAdmin: "27100",
		WardAdmin:     "北区",
		WardCodeAdmin: "27127",
	}}, UsecaseItem{
		ID:              "id",
		Name:            "name",
		Prefecture:      "大阪府",
		CityName:        "大阪市/北区",
		DataFormat:      "フォルダ",
		hideCityAndWard: true,
	}.DataCatalogs())
}

func TestUsecaseItem_DataCatalogs_JGD2024(t *testing.T) {
	asset := func(url string) *cms.PublicAsset {
		return &cms.PublicAsset{Asset: cms.Asset{URL: url}}
	}

	// the asset comes before the URL field, as for the JGD2011 version, and the URL is made
	// from the format in the same way
	res := UsecaseItem{
		ID:             "id",
		CityName:       "city",
		DataFormat:     "3D Tiles",
		Data:           asset("https://example.com/a.zip"),
		DataJGD2024:    "https://example.com/a_2024.zip",
		DataURLJGD2024: "https://example.com/ignored.zip",
	}.DataCatalogs()
	assert.Len(t, res, 1)
	assert.Equal(t, "https://example.com/a/tileset.json", res[0].URL)
	assert.Equal(t, "https://example.com/a_2024/tileset.json", res[0].URLJGD2024)

	res = UsecaseItem{
		ID:             "id",
		CityName:       "city",
		DataFormat:     "CZML",
		DataURL:        "https://example.com/a.czml",
		DataURLJGD2024: "https://example.com/a_2024.czml",
	}.DataCatalogs()
	assert.Equal(t, "https://example.com/a.czml", res[0].URL)
	assert.Equal(t, "https://example.com/a_2024.czml", res[0].URLJGD2024)

	// the keys of the fields in CMS
	var fromCMS UsecaseItem
	assert.NoError(t, json.Unmarshal([]byte(`{"id":"id","data_format":"CZML","data_jgd2024":{"url":"https://example.com/a_2024.czml"},"url_jgd2024":"https://example.com/b_2024.czml"}`), &fromCMS))
	assert.Equal(t, usecaseAssetURL("https://example.com/a_2024.czml"), fromCMS.DataJGD2024)
	assert.Equal(t, "https://example.com/b_2024.czml", fromCMS.DataURLJGD2024)

	// the items of a project are decoded at once, so the field must not fail whatever it has
	for in, want := range map[string]string{
		`{"id":"id"}`:                                        "",
		`{"id":"id","data_jgd2024":null}`:                    "",
		`{"id":"id","data_jgd2024":{}}`:                      "",
		`{"id":"id","data_jgd2024":[]}`:                      "",
		`{"id":"id","data_jgd2024":123}`:                     "",
		`{"id":"id","data_jgd2024":"https://example.com/s"}`: "https://example.com/s",
		`{"id":"id","data_jgd2024":[{"url":"https://example.com/1"},{"url":"https://example.com/2"}]}`: "https://example.com/1",
	} {
		var item UsecaseItem
		assert.NoError(t, json.Unmarshal([]byte(in), &item), in)
		assert.Equal(t, usecaseAssetURL(want), item.DataJGD2024, in)
		assert.Equal(t, "id", item.ID, in)
	}

	// no JGD2024 version
	res = UsecaseItem{
		ID:         "id",
		CityName:   "city",
		DataFormat: "3D Tiles",
		Data:       asset("https://example.com/a.zip"),
	}.DataCatalogs()
	assert.Equal(t, "", res[0].URLJGD2024)

	// the JGD2024 version of the data in config is in the config
	res = UsecaseItem{
		ID:       "id",
		CityName: "city",
		Config:   `{"data":[{"name":"a","url":"https://example.com/a","type":"3dtiles","url_jgd2024":"https://example.com/a_2024"},{"name":"b","url":"https://example.com/b","type":"czml"}]}`,
	}.DataCatalogs()
	assert.Equal(t, "https://example.com/a_2024", res[0].Config.Data[0].URLJGD2024)
	assert.Equal(t, "", res[0].Config.Data[1].URLJGD2024)
}
