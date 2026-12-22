package datacatalogutil

type DataCatalogItemConfig struct {
	Data []DataCatalogItemConfigItem `json:"data,omitempty"`
}

type DataCatalogItemConfigItem struct {
	Name string `json:"name"`
	URL  string `json:"url"`
	// URLJGD2024 is the URL of the JGD2024 version of the data of URL: the same data with
	// JGD2024 heights. It is optional.
	URLJGD2024     string   `json:"url_jgd2024,omitempty"`
	Type           string   `json:"type"`
	Layers         []string `json:"layer,omitempty"`
	OriginalURL    string   `json:"originalUrl,omitempty"`
	OriginalFormat string   `json:"originalFormat,omitempty"`
}
