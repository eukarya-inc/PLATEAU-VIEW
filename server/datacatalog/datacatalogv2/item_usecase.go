package datacatalogv2

import (
	"encoding/json"
	"strings"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/datacatalogv2/datacatalogutil"
	"github.com/eukarya-inc/jpareacode"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/reearth/reearthx/util"
	"github.com/samber/lo"
)

const folder = "フォルダ"
const folderEn = "folder"

type UsecaseItem struct {
	ID          string           `json:"id,omitempty"`
	Name        string           `json:"name,omitempty"`
	Prefecture  string           `json:"prefecture,omitempty"`
	CityName    string           `json:"city_name,omitempty"`
	WardName    string           `json:"ward_name,omitempty"`
	OpenDataURL string           `json:"opendata_url,omitempty"`
	Description string           `json:"description,omitempty"`
	Year        string           `json:"year,omitempty"`
	Data        *cms.PublicAsset `json:"data,omitempty"`
	DataFormat  string           `json:"data_format,omitempty"`
	DataURL     string           `json:"data_url,omitempty"`
	// DataJGD2024 and DataURLJGD2024 are the JGD2024 version of Data and DataURL: the same data
	// with JGD2024 heights. They are optional. The asset comes before the URL, as Data does.
	// The JGD2024 version of the data in Config is in "url_jgd2024" of each of them.
	DataJGD2024     usecaseAssetURL `json:"data_jgd2024,omitempty"`
	DataURLJGD2024  string          `json:"url_jgd2024,omitempty"`
	DataLayers      string          `json:"data_layer,omitempty"`
	Config          string          `json:"config,omitempty"`
	Order           *int            `json:"order,omitempty"`
	Category        string          `json:"category,omitempty"`
	Type            string          `json:"type,omitempty"`
	TypeEn          string          `json:"type_en,omitempty"`
	Infobox         bool            `json:"infobox,omitempty"`
	hideCityAndWard bool            `json:"-"`
}

// usecaseAssetURL is the URL of the asset of an asset field.
//
// It never fails to be decoded, whatever the field has: all the use case items of a project are
// decoded at once, so an error here would take every dataset of the project away. A field that
// holds several assets gives the first one.
type usecaseAssetURL string

func (a *usecaseAssetURL) UnmarshalJSON(b []byte) error {
	type asset struct {
		URL string `json:"url"`
	}

	var one asset
	var many []asset
	var url string
	if err := json.Unmarshal(b, &one); err == nil {
		url = one.URL
	} else if err := json.Unmarshal(b, &many); err == nil && len(many) > 0 {
		url = many[0].URL
	} else {
		_ = json.Unmarshal(b, &url)
	}
	*a = usecaseAssetURL(url)
	return nil
}

func (i UsecaseItem) GetCityName() string {
	return i.CityName
}

func (i UsecaseItem) DataCatalogs() []DataCatalogItem {
	pref, prefCodeInt := normalizePref(i.Prefecture)
	prefCode := jpareacode.FormatPrefectureCode(prefCodeInt)

	var cName, wName string
	if i.WardName != "" {
		cName = i.CityName
		wName = i.WardName
	} else {
		cName, wName, _ = strings.Cut(i.CityName, "/")
	}

	cCode := datacatalogutil.CityCode("", cName, "", prefCodeInt)
	var wCode string
	if wName != "" {
		wCode = datacatalogutil.CityCode("", cName, wName, prefCodeInt)
	}

	var city, cityCode, cityAdmin, cityCodeAdmin string
	if i.hideCityAndWard {
		cityAdmin = cName
		cityCodeAdmin = cCode
	} else {
		city = cName
		cityCode = cCode
	}

	var ward, wardCode, wardAdmin, wardCodeAdmin string
	if i.hideCityAndWard {
		wardAdmin = wName
		wardCodeAdmin = wCode
	} else {
		ward = wName
		wardCode = wCode
	}

	if i.DataFormat == folder {
		return []DataCatalogItem{{
			ID:          i.ID,
			Name:        i.Name,
			Type:        folder,
			TypeEn:      folderEn,
			Pref:        pref,
			PrefCode:    prefCode,
			City:        city,
			CityCode:    cityCode,
			Ward:        ward,
			WardCode:    wardCode,
			Description: i.Description,
			Family:      "generic",
			Edition:     "2022",
			// hidden fields
			CityAdmin:     cityAdmin,
			CityCodeAdmin: cityCodeAdmin,
			WardAdmin:     wardAdmin,
			WardCodeAdmin: wardCodeAdmin,
		}}
	}

	var c *datacatalogutil.DataCatalogItemConfig
	_ = json.Unmarshal([]byte(i.Config), &c)

	u := ""
	if i.Data != nil && i.Data.URL != "" {
		u = i.Data.URL
	}
	if u == "" {
		u = i.DataURL
	}

	uJGD2024 := string(i.DataJGD2024)
	if uJGD2024 == "" {
		uJGD2024 = i.DataURLJGD2024
	}

	f := formatTypeEn(i.DataFormat)

	var layers []string
	if i.DataLayers != "" {
		layers = lo.Filter(util.Map(strings.Split(i.DataLayers, ","), strings.TrimSpace), func(s string, _ int) bool { return s != "" })
	}

	ty, tyen := i.Type, i.TypeEn
	if ty != "" && tyen == "" {
		tyen = ty
	}
	if ty == "" || ty == "ユースケース" || tyen == "usecase" {
		ty = "ユースケース"
		tyen = "usecase"
	}

	cat := i.Category
	if cat == "" && ty != "ユースケース" {
		cat = "ユースケース"
	}

	return []DataCatalogItem{{
		ID:          i.ID,
		Name:        i.Name,
		Type:        ty,
		TypeEn:      tyen,
		Pref:        pref,
		PrefCode:    prefCode,
		City:        city,
		CityCode:    cityCode,
		Ward:        ward,
		WardCode:    wardCode,
		Format:      f,
		URL:         datacatalogutil.AssetURLFromFormat(u, f),
		URLJGD2024:  datacatalogutil.AssetURLFromFormat(uJGD2024, f),
		Description: i.Description,
		Config:      c,
		Layers:      layers,
		Year:        yearInt(i.Year),
		OpenDataURL: i.OpenDataURL,
		Order:       i.Order,
		RootType:    pref != zenkyu,
		Category:    cat,
		Infobox:     i.Infobox,
		Family:      "generic",
		Edition:     "2022",
		// hidden fields
		CityAdmin:     cityAdmin,
		CityCodeAdmin: cityCodeAdmin,
		WardAdmin:     wardAdmin,
		WardCodeAdmin: wardCodeAdmin,
	}}
}
