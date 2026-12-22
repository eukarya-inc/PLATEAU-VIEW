package plateauapi

import (
	"fmt"
	"slices"
	"sort"
	"strings"
	"time"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/datacatalogv2/datacatalogutil"
	"github.com/samber/lo"
)

func FindItem(d Dataset, id ID) DatasetItem {
	res, _ := lo.Find(d.GetItems(), func(i DatasetItem) bool {
		return i.GetID() == id
	})
	return res
}

type Areas map[AreaType][]Area

func (a Areas) Append(cat AreaType, as []Area) {
	a[cat] = append(a[cat], as...)
}

func (a Areas) All() []Area {
	entries := lo.Entries(a)
	sort.Slice(entries, func(i, j int) bool {
		return slices.Index(AllAreaType, entries[i].Key) < slices.Index(AllAreaType, entries[j].Key)
	})
	return lo.FlatMap(entries, func(e lo.Entry[AreaType, []Area], _ int) []Area {
		return e.Value
	})
}

func (a Areas) Filter(f func(a Area) bool) []Area {
	return lo.Filter(a.All(), func(a Area, _ int) bool {
		return f(a)
	})
}

func (a Areas) Find(f func(a Area) bool) Area {
	res, _ := lo.Find(a.All(), f)
	return res
}

func (a Areas) FindByCode(code AreaCode) Area {
	return a.Find(func(a Area) bool {
		return a.GetCode() == code
	})
}

func (a Areas) FindByCodeAndType(code AreaCode, ty AreaType) Area {
	areas := a[ty]
	if areas == nil {
		return nil
	}
	res, _ := lo.Find(areas, func(a Area) bool {
		return a.GetCode() == code
	})
	return res
}

func (a *Areas) Area(id ID) Area {
	for _, area := range a.All() {
		if area.GetID() == id {
			return area
		}
	}
	return nil
}

func DatasetTypeCategoryFromDataset(d Dataset) DatasetTypeCategory {
	switch d.(type) {
	case PlateauDataset:
		return DatasetTypeCategoryPlateau
	case *PlateauDataset:
		return DatasetTypeCategoryPlateau
	case RelatedDataset:
		return DatasetTypeCategoryRelated
	case *RelatedDataset:
		return DatasetTypeCategoryRelated
	case GenericDataset:
		return DatasetTypeCategoryGeneric
	case *GenericDataset:
		return DatasetTypeCategoryGeneric
	}
	return ""
}

type Datasets map[DatasetTypeCategory][]Dataset

func (d Datasets) Append(cat DatasetTypeCategory, ds []Dataset) {
	d[cat] = append(d[cat], ds...)
}

func (d Datasets) All() []Dataset {
	entries := lo.Entries(d)
	sort.Slice(entries, func(i, j int) bool {
		return slices.Index(AllDatasetTypeCategory, entries[i].Key) < slices.Index(AllDatasetTypeCategory, entries[j].Key)
	})
	return lo.FlatMap(entries, func(e lo.Entry[DatasetTypeCategory, []Dataset], _ int) []Dataset {
		return e.Value
	})
}

func (d Datasets) Filter(f func(d Dataset) bool) []Dataset {
	return lo.Filter(d.All(), func(d Dataset, _ int) bool {
		return f(d)
	})
}

func (d *Datasets) Dataset(id ID) Dataset {
	for _, ds := range d.All() {
		if ds.GetID() == id {
			return ds
		}
	}
	return nil
}

func (d *Datasets) Item(id ID) DatasetItem {
	for _, ds := range d.All() {
		if item := FindItem(ds, id); item != nil {
			return item
		}
	}
	return nil
}

type DatasetTypes map[DatasetTypeCategory][]DatasetType

func (d DatasetTypes) Append(cat DatasetTypeCategory, ds []DatasetType) {
	d[cat] = append(d[cat], ds...)
}

func (d DatasetTypes) All() []DatasetType {
	entries := lo.Entries(d)
	sort.Slice(entries, func(i, j int) bool {
		return slices.Index(AllDatasetTypeCategory, entries[i].Key) < slices.Index(AllDatasetTypeCategory, entries[j].Key)
	})
	return lo.FlatMap(entries, func(e lo.Entry[DatasetTypeCategory, []DatasetType], _ int) []DatasetType {
		return e.Value
	})
}

func (d DatasetTypes) CodeMap(cat DatasetTypeCategory) map[string]DatasetType {
	res := make(map[string]DatasetType)
	for _, ds := range d[cat] {
		ds := ds
		res[ds.GetCode()] = ds
	}
	return res
}

func (d DatasetTypes) DatasetTypesByCategory(cat DatasetTypeCategory) []DatasetType {
	if cat == "" {
		return d.All()
	}
	return d[cat]
}

func (d DatasetTypes) DatasetTypesByCategories(categories []DatasetTypeCategory) (res []DatasetType) {
	for _, cat := range categories {
		res = append(res, d[cat]...)
	}

	slices.SortStableFunc(res, func(a, b DatasetType) int {
		return strings.Compare(a.GetCode(), b.GetCode())
	})

	return res
}

func (d DatasetTypes) Filter(f func(d DatasetType) bool) []DatasetType {
	return lo.Filter(d.All(), func(d DatasetType, _ int) bool {
		return f(d)
	})
}

func (d *DatasetTypes) DatasetType(id ID) DatasetType {
	for _, ds := range d.All() {
		if ds.GetID() == id {
			return ds
		}
	}
	return nil
}

func (d DatasetTypes) FindByCode(code string, cat DatasetTypeCategory) DatasetType {
	types := d.DatasetTypesByCategory(cat)
	t, _ := lo.Find(types, func(d DatasetType) bool {
		return d.GetCode() == code
	})
	return t
}

func (s *PlateauSpec) Minor(name string) *PlateauSpecMinor {
	for _, minor := range s.MinorVersions {
		if minor.Name == name {
			return minor
		}
	}
	return nil
}

func FindSpecMinorByName(specs []PlateauSpec, name string) *PlateauSpecMinor {
	for _, spec := range specs {
		if specMinor := spec.Minor(name); specMinor != nil {
			return specMinor
		}
	}
	return nil
}

func stageFromCityGMLDataset(ds *CityGMLDataset) string {
	admin := ds.Admin
	if admin == nil {
		return ""
	}

	return AdminFrom(admin).Stage
}

func (d PlateauDatasetType) GetYear() int {
	return d.Year
}

func (d PlateauSpec) GetYear() int {
	return d.Year
}

func (d PlateauSpecMinor) GetYear() int {
	return d.Year
}

var _ YearNode = (*PlateauDatasetType)(nil)
var _ YearNode = (*PlateauSpec)(nil)
var _ YearNode = (*PlateauSpecMinor)(nil)

func IsLayerSupported(format DatasetFormat) bool {
	return datacatalogutil.IsLayerSupported(strings.ToLower(string(format)))
}

func CityGMLDatasetIDFrom(areaCode AreaCode) ID {
	return NewID(areaCode.String(), TypeCityGML)
}

// GspatialjpFileKind is the role of a file listed on a G空間情報センター
// dataset page (a CKAN resource). データ目録と索引図はデータカタログでは
// 公開しないため種別を持たない。
type GspatialjpFileKind string

const (
	// CityGML の結合 zip (リソース名 "CityGML（vN）")
	GspatialjpFileKindCityGML GspatialjpFileKind = "citygml"
	// 3D Tiles・MVT の結合 zip (リソース名 "3D Tiles, MVT（vN）")
	GspatialjpFileKind3DTilesMVT GspatialjpFileKind = "3dtiles_mvt"
	// 関連データセットの結合 zip (リソース名 "関連データセット（vN）")
	GspatialjpFileKindRelated GspatialjpFileKind = "related"
	// その他のファイル (その他データセット、GeoTIFF など)
	GspatialjpFileKindOther GspatialjpFileKind = "other"
)

// GspatialjpFile is a file listed on the G空間情報センター dataset page of a
// city. It may differ from the files in the data catalog, as CMS can hold a
// newer build that has not been published there yet. It is attached to
// CityGMLDataset as a Go-only field (see extraFields in gqlgen.yml), so it
// travels through the in-memory repo and the cache JSON without being part of
// the GraphQL schema.
type GspatialjpFile struct {
	Kind GspatialjpFileKind `json:"kind"`
	// Name is the resource name on G空間情報センター, e.g. "CityGML（v5）".
	Name string `json:"name,omitempty"`
	URL  string `json:"url"`
	// FileSize is the CMS-reported size in bytes when the file is a CMS
	// asset whose size is known, or 0.
	FileSize int64 `json:"fileSize,omitempty"`
}

type VagueID interface {
	VagueID() string
}

func (a *PlateauDataset) VagueID() string {
	return fmt.Sprintf("d_%s_%s", mostDetailedAreaCodeFrom(a), a.TypeCode)
}

func getVagueID(n any) string {
	if v, ok := n.(VagueID); ok && v != nil {
		return v.VagueID()
	}
	return ""
}

func ToDatasets[T Dataset](p []T) []Dataset {
	res := make([]Dataset, 0, len(p))
	for _, ds := range p {
		res = append(res, ds)
	}
	return res
}

func PlateauDatasetsToGenericDatasets(p []*PlateauDataset, typeID ID, typeCode, idSuffix string) []*GenericDataset {
	res := make([]*GenericDataset, 0, len(p))
	for _, ds := range p {
		res = append(res, PlateauDatasetToGenericDataset(ds, typeID, typeCode, idSuffix))
	}
	return res
}

func PlateauDatasetToGenericDataset(p *PlateauDataset, typeID ID, typeCode string, idSuffix string) *GenericDataset {
	cityCode := p.CityCode.RefString()
	rawID := strings.TrimPrefix(p.ID.String(), "d_")
	newID := p.ID
	if idSuffix != "" {
		newID = ID(string(p.ID) + "_" + idSuffix)
	}

	// every CRS is kept, and GenericDataset.items returns the items of one of them
	plateauItems := PlateauDatasetItemsOfEveryCrs(p.Items)
	items := make([]*GenericDatasetItem, 0, len(plateauItems))
	for _, item := range plateauItems {
		itemID := item.ID.String()
		if idSuffix != "" {
			if ids := strings.Split(itemID, rawID); len(ids) == 2 {
				itemID = fmt.Sprintf("%s%s_%s%s", ids[0], rawID, idSuffix, ids[1])
			}
		}

		items = append(items, &GenericDatasetItem{
			ID:       ID(itemID),
			Format:   item.Format,
			Name:     item.Name,
			URL:      item.URL,
			Layers:   item.Layers,
			Crs:      item.Crs,
			ParentID: newID,
		})
	}

	_ = cityCode
	return &GenericDataset{
		ID:                newID,
		Name:              p.Name,
		Description:       p.Description,
		Year:              p.Year,
		Admin:             p.Admin,
		RegisterationYear: p.RegisterationYear,
		Groups:            p.Groups,
		OpenDataURL:       p.OpenDataURL,
		PrefectureID:      p.PrefectureID,
		PrefectureCode:    p.PrefectureCode,
		CityID:            p.CityID,
		CityCode:          p.CityCode,
		WardID:            p.WardID,
		WardCode:          p.WardCode,
		TypeID:            typeID,
		TypeCode:          typeCode,
		Items:             items,
	}
}

type Admin struct {
	Stage          string     `json:"stage,omitempty"`
	CMSURL         string     `json:"cmsUrl,omitempty"`
	CMSItemID      string     `json:"cmsItemId,omitempty"`
	CreatedAt      *time.Time `json:"createdAt,omitempty"`
	UpdatedAt      *time.Time `json:"updatedAt,omitempty"`
	SubAreaCode    string     `json:"subAreaCode,omitempty"`
	CityGMLAssetID string     `json:"cityGmlAssetId,omitempty"`
	CityGMLURLs    []string   `json:"cityGmlUrls,omitempty"`
	MaxLODURLs     []string   `json:"maxLodUrls,omitempty"`
}

func (a Admin) IsEmpty() bool {
	return a.Stage == "" &&
		a.CMSURL == "" &&
		a.CMSItemID == "" &&
		a.CreatedAt == nil &&
		a.UpdatedAt == nil &&
		a.SubAreaCode == "" &&
		a.CityGMLAssetID == "" &&
		len(a.CityGMLURLs) == 0 &&
		len(a.MaxLODURLs) == 0
}

func AdminFrom(a any) (admin Admin) {
	if a == nil {
		return
	}

	if a, ok := a.(*Admin); ok {
		if a != nil {
			return *a
		}
		return
	}

	if admin, ok := a.(Admin); ok {
		return admin
	}

	// Handle map[string]any from JSON unmarshaling (e.g., when loading from cache)
	if m, ok := a.(map[string]any); ok {
		if v, ok := m["stage"].(string); ok {
			admin.Stage = v
		}
		if v, ok := m["cmsUrl"].(string); ok {
			admin.CMSURL = v
		}
		if v, ok := m["cmsItemId"].(string); ok {
			admin.CMSItemID = v
		}
		if v, ok := m["subAreaCode"].(string); ok {
			admin.SubAreaCode = v
		}
		if v, ok := m["cityGmlAssetId"].(string); ok {
			admin.CityGMLAssetID = v
		}
		if v, ok := m["cityGmlUrls"].([]any); ok {
			for _, u := range v {
				if s, ok := u.(string); ok {
					admin.CityGMLURLs = append(admin.CityGMLURLs, s)
				}
			}
		}
		if v, ok := m["maxLodUrls"].([]any); ok {
			for _, u := range v {
				if s, ok := u.(string); ok {
					admin.MaxLODURLs = append(admin.MaxLODURLs, s)
				}
			}
		}
		if v, ok := m["createdAt"].(string); ok {
			if t, err := time.Parse(time.RFC3339, v); err == nil {
				admin.CreatedAt = &t
			}
		}
		if v, ok := m["updatedAt"].(string); ok {
			if t, err := time.Parse(time.RFC3339, v); err == nil {
				admin.UpdatedAt = &t
			}
		}
		return admin
	}

	return
}

var globalAreaCode = AreaCode("global")
var globalAreaName = "全球"
var globalAreaID = NewID("global", TypeGlobal)

// NewGlobalArea creates a new GlobalArea instance
func NewGlobalArea() *GlobalArea {
	return &GlobalArea{
		ID:       globalAreaID,
		Type:     AreaTypeGlobal,
		Code:     globalAreaCode,
		Name:     globalAreaName,
		ParentID: nil,
		Parent:   nil,
		Children: []Area{},
		Datasets: []Dataset{},
	}
}
