package cmsintegrationcommon

import (
	"context"
	"errors"
	"fmt"
	"maps"
	"net/url"
	"path"
	"regexp"
	"slices"
	"strings"

	cms "github.com/reearth/reearth-cms-api/go"
)

const (
	// JGD2024AssetSuffix is at the end of the name of an asset converted with JGD2024 heights.
	JGD2024AssetSuffix = "_jgd2024"
	// FullAttributesAssetSuffix is at the end of the name of an asset that has every attribute.
	FullAttributesAssetSuffix = "_full"
)

var assetVariantSuffixes = []string{JGD2024AssetSuffix, FullAttributesAssetSuffix}

var (
	// reAssetNamePrefix matches an asset name up to its feature type: `13101_chiyoda-ku_city_2024_citygml_1_op_`
	reAssetNamePrefix = regexp.MustCompile(`^.*?_citygml_\d+_(?:op_)?`)
	// reAssetNameLOD matches the LOD of an asset name and what may follow it: `_lod1`, `_lod2_no_texture`
	reAssetNameLOD = regexp.MustCompile(`_lod\d\d?((?:_interior)?(?:_no_texture)?)$`)
)

// TrimAssetVariants removes the variant suffixes from the end of an asset name, in any order.
// name must not have a file extension.
func TrimAssetVariants(name string) (_ string, jgd2024, full bool) {
	for {
		trimmed := false
		for _, s := range assetVariantSuffixes {
			n, ok := strings.CutSuffix(name, s)
			if !ok {
				continue
			}
			name = n
			trimmed = true
			switch s {
			case JGD2024AssetSuffix:
				jgd2024 = true
			case FullAttributesAssetSuffix:
				full = true
			}
		}
		if !trimmed {
			return name, jgd2024, full
		}
	}
}

// IsJGD2024Asset reports whether the asset file name or URL is of the JGD2024 variant.
func IsJGD2024Asset(nameOrURL string) bool {
	_, jgd2024, _ := TrimAssetVariants(assetBaseName(nameOrURL))
	return jgd2024
}

// AssetsWithoutJGD2024 returns the JGD2011 assets (file names or URLs) that have no JGD2024
// version among the given assets. A JGD2024 asset is the version of a JGD2011 asset when
// their names are the same without the variant suffixes, so a `_full_jgd2024` asset counts
// as the JGD2024 version of the default one too.
//
// The names are compared as the data catalog reads them, because an item may hold older
// assets named differently from what the conversion outputs now:
//   - Everything up to the feature type (city, year, update count and "_op") is ignored:
//     `…_2024_citygml_1_lsld_mvt` and `…_2025_citygml_1_op_lsld_mvt_jgd2024` are the same data.
//   - A JGD2011 asset without a LOD has its JGD2024 version in the one with a LOD
//     (`…_urf_UseDistrict_mvt` and `…_urf_UseDistrict_mvt_lod1_jgd2024`), unless a JGD2011
//     asset has that LOD, as alignJGD2024ItemLODs of the data catalog pairs them.
//
// When several JGD2024 assets could be the version of one JGD2011 asset (two LODs for an asset
// without a LOD, or two years), any of them counts: this tells what is left to convert, and
// converting again would not make the pairing less ambiguous.
func AssetsWithoutJGD2024(namesOrURLs []string) []string {
	key := func(n string) (string, bool) {
		name, j, _ := TrimAssetVariants(assetBaseName(n))
		if reAssetNamePrefix.MatchString(name) {
			return reAssetNamePrefix.ReplaceAllString(name, ""), j
		}
		return strings.ReplaceAll(name, "_op_", "_"), j
	}
	jgd2011 := map[string]struct{}{}
	for _, n := range namesOrURLs {
		if name, j := key(n); !j {
			jgd2011[name] = struct{}{}
		}
	}
	jgd2024 := map[string]struct{}{}
	for _, n := range namesOrURLs {
		name, j := key(n)
		if !j {
			continue
		}
		jgd2024[name] = struct{}{}
		// a JGD2024 asset whose LOD no JGD2011 asset has is the version of the one without a LOD
		if _, ok := jgd2011[name]; !ok {
			jgd2024[reAssetNameLOD.ReplaceAllString(name, "$1")] = struct{}{}
		}
	}
	var res []string
	for _, n := range namesOrURLs {
		name, j := key(n)
		if j {
			continue
		}
		if _, ok := jgd2024[name]; !ok {
			res = append(res, n)
		}
	}
	return res
}

func assetBaseName(nameOrURL string) string {
	name := nameOrURL
	if u, err := url.Parse(nameOrURL); err == nil && u.Path != "" {
		name = u.Path
	}
	name = path.Base(name)
	return strings.TrimSuffix(name, path.Ext(name))
}

// isMVTAsset reports whether the asset is MVT, whose name has "_mvt" or "_dm_geometric_attributes".
func isMVTAsset(nameOrURL string) bool {
	name := assetBaseName(nameOrURL)
	return strings.Contains(name, "_mvt") || strings.Contains(name, "_dm_geometric_attributes")
}

// convertedVariant tells which existing assets a conversion replaces.
type convertedVariant struct {
	// converted is true when the conversion output any asset.
	converted bool
	// jgd2024 is the CRS of the converted assets.
	jgd2024 bool
	// mvt is true when the conversion output any MVT.
	mvt bool
	// others is true when the conversion output any asset that is not MVT (3D Tiles).
	others bool
}

// replaces reports whether the converted assets replace the existing asset. Only the assets
// of the same CRS are replaced, and MVT only by a conversion that output MVT, and the
// others only by a conversion that output any of them.
func (v convertedVariant) replaces(name string) bool {
	if !v.converted || IsJGD2024Asset(name) != v.jgd2024 {
		return false
	}
	if isMVTAsset(name) {
		return v.mvt
	}
	return v.others
}

// MergeConvertedAssets returns the assets of a field after a conversion. The converted
// assets replace the existing assets of the same CRS, and the existing assets of the other
// CRS are kept, so converting into JGD2024 does not remove the JGD2011 assets and vice versa.
// The CRS is read from the `_jgd2024` suffix of every asset, 3D Tiles and MVT alike. MVT is
// replaced only when the conversion output MVT, and 3D Tiles only when it output 3D Tiles.
//
// names maps every asset ID in existing and converted to its file name or URL. An existing
// asset that is not in names no longer exists in CMS and is removed. The converted assets
// must all be of the same CRS.
func MergeConvertedAssets(existing, converted []string, names map[string]string) ([]string, error) {
	v, err := convertedCRS(converted, names)
	if err != nil {
		return nil, err
	}

	res := make([]string, 0, len(existing)+len(converted))
	for _, id := range existing {
		if name, ok := names[id]; ok && !v.replaces(name) {
			res = append(res, id)
		}
	}
	res = append(res, converted...)
	slices.Sort(res)
	return res, nil
}

// ConvertedAssetsGoToGroups reports whether the converted assets of the item are put in its
// groups (MergeConvertedItems) and not in its data field (MergeConvertedAssets).
//
// useGroups is the setting of the feature type. An item that already keeps assets in its groups
// gets the converted assets there whatever the setting says: with the setting off by mistake,
// they went to the data field, beside the groups of the same data, and the data catalog made
// another dataset of them. So the setting decides only for an item with no assets in groups.
func ConvertedAssetsGoToGroups(useGroups bool, existing []FeatureItemDatum) bool {
	return useGroups || slices.ContainsFunc(existing, func(d FeatureItemDatum) bool {
		return len(d.Data) > 0
	})
}

// MatchConvertedKeys returns converted with its keys replaced by the keys of the existing
// groups that hold the same data, so that MergeConvertedItems puts the converted assets in them
// and does not make new groups beside them.
//
// The key of a group made by an older conversion can differ from the key of the same data in
// the conversion now (`urf_UseDistrict` and `urf_UseDistrict_mvt`). The name and the description
// of a dataset are on that group, so a new group must not take its place.
//
// A converted key goes to one of the existing groups that have the key or have an asset for
// which keyOf, which makes the key from an asset name, gives the key: the first of them that has
// a name or a description, or else the group of the key, or else the first of them. Preferring
// the group with a name or a description also brings back together an item that an earlier
// conversion split into two groups, as its assets are replaced. A group whose key is empty or
// shared with another group is never chosen for its assets, because MergeConvertedItems tells
// groups apart by key.
func MatchConvertedKeys(existing []FeatureItemDatum, converted map[string][]string, names map[string]string, keyOf func(name string) string) map[string][]string {
	count := map[string]int{}
	for _, d := range existing {
		count[d.Key]++
	}
	holds := func(d FeatureItemDatum, k string) bool {
		if d.Key == k {
			return true
		}
		if d.Key == "" || count[d.Key] > 1 {
			return false
		}
		return slices.ContainsFunc(d.Data, func(id string) bool {
			name, ok := names[id]
			return ok && keyOf(path.Base(name)) == k
		})
	}

	res := make(map[string][]string, len(converted))
	for _, k := range slices.Sorted(maps.Keys(converted)) {
		target, described := "", false
		for _, d := range existing {
			if !holds(d, k) {
				continue
			}
			if d.Name != "" || d.Desc != "" {
				target, described = d.Key, true
				break
			}
			if target == "" || d.Key == k {
				target = d.Key
			}
		}
		if target == "" && !described {
			target = k
		}
		res[target] = append(res[target], converted[k]...)
	}
	return res
}

// MergeConvertedItems is MergeConvertedAssets for a feature type that keeps its assets in
// groups. converted maps a group key to the converted assets, and newID makes the ID of a
// group that does not exist yet. A group left with no assets is removed.
func MergeConvertedItems(existing []FeatureItemDatum, converted map[string][]string, keys []string, names map[string]string, newID func() string) ([]FeatureItemDatum, error) {
	var all []string
	for _, k := range keys {
		all = append(all, converted[k]...)
	}
	v, err := convertedCRS(all, names)
	if err != nil {
		return nil, err
	}

	// keys of the result: the converted groups in the order of keys, then the existing
	// groups that the conversion did not output
	byKey := map[string]FeatureItemDatum{}
	for _, d := range existing {
		if _, ok := byKey[d.Key]; !ok {
			byKey[d.Key] = d
		}
	}
	order := make([]string, 0, len(existing)+len(keys))
	seen := map[string]struct{}{}
	for _, k := range keys {
		if _, ok := seen[k]; ok {
			continue
		}
		seen[k] = struct{}{}
		order = append(order, k)
		if _, ok := byKey[k]; !ok {
			byKey[k] = FeatureItemDatum{ID: newID(), Key: k}
		}
	}
	for _, d := range existing {
		if _, ok := seen[d.Key]; !ok {
			seen[d.Key] = struct{}{}
			order = append(order, d.Key)
		}
	}

	res := make([]FeatureItemDatum, 0, len(order))
	for _, k := range order {
		d := byKey[k]
		var data []string
		for _, id := range d.Data {
			if name, ok := names[id]; ok && !v.replaces(name) {
				data = append(data, id)
			}
		}
		data = append(data, converted[k]...)
		if len(data) == 0 {
			continue
		}
		slices.Sort(data)
		res = append(res, FeatureItemDatum{ID: d.ID, Key: d.Key, Data: data})
	}
	return res, nil
}

// CRS is the CRS of converted assets, which is in the name of an asset as `_jgd2024`.
type CRS string

const (
	CRSJGD2011 CRS = "JGD2011"
	CRSJGD2024 CRS = "JGD2024"
)

// ParseCRS reads a CRS name such as "JGD2024" (case-insensitive).
func ParseCRS(s string) (CRS, bool) {
	switch c := CRS(strings.ToUpper(strings.TrimSpace(s))); c {
	case CRSJGD2011, CRSJGD2024:
		return c, true
	}
	return "", false
}

// ConvertedCRS returns the CRS of the converted assets, read from their names. It is empty
// when there is no converted asset.
func ConvertedCRS(converted []string, names map[string]string) (CRS, error) {
	v, err := convertedCRS(converted, names)
	if err != nil || !v.converted {
		return "", err
	}
	if v.jgd2024 {
		return CRSJGD2024, nil
	}
	return CRSJGD2011, nil
}

// convertedCRS reads the CRS of the converted assets.
func convertedCRS(converted []string, names map[string]string) (v convertedVariant, _ error) {
	for _, id := range converted {
		name, ok := names[id]
		if !ok {
			return convertedVariant{}, fmt.Errorf("unknown asset name: %s", id)
		}
		if isMVTAsset(name) {
			v.mvt = true
		} else {
			v.others = true
		}
		j := IsJGD2024Asset(name)
		if !v.converted {
			v.jgd2024 = j
			v.converted = true
		} else if j != v.jgd2024 {
			return convertedVariant{}, fmt.Errorf("converted assets mix JGD2011 and JGD2024: %s", name)
		}
	}
	return v, nil
}

// AssetGetter gets an asset from CMS.
type AssetGetter interface {
	Asset(ctx context.Context, id string) (*cms.Asset, error)
}

// AssetNames returns the file names (or URLs when the name is empty) of the assets.
// Assets that no longer exist in CMS are left out.
func AssetNames(ctx context.Context, c AssetGetter, ids []string) (map[string]string, error) {
	res := make(map[string]string, len(ids))
	for _, id := range ids {
		if _, ok := res[id]; ok || id == "" {
			continue
		}
		a, err := c.Asset(ctx, id)
		if errors.Is(err, cms.ErrNotFound) {
			continue
		}
		if err != nil {
			return nil, fmt.Errorf("failed to get asset %s: %w", id, err)
		}
		name := a.Name
		if name == "" {
			name = a.URL
		}
		res[id] = name
	}
	return res, nil
}
