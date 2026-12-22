package plateauapi

import "strings"

// Choices and variants of PLATEAU dataset items
//
// The items of a PLATEAU dataset differ along two kinds of axes.
//
// A choice is an item that a user picks. Format (3D Tiles / MVT), LOD, texture,
// interior, flooding scale and the attribute set (AttributeSet) are choices: VIEW lists
// every item of PlateauDataset.items in the dataset's menu by its name (e.g.
// "LOD2（テクスチャなし）", "LOD1（全ての属性）"), and the user selects one of them. So items
// that differ only in these are all returned.
//
// A variant is another version of the same choice, which a user does not need to pick in
// order to see the data. The CRS of the heights (Crs) is a variant. If it were listed as
// items, VIEW's menu would show the same LOD twice. So PlateauDataset.items returns the
// items of one CRS, and the others only when they are asked for. PlateauDataset.allItems
// returns every item.
//
// The attribute set used to be a variant too. It became a choice because the default
// items no longer have any attribute: a dataset whose only LOD is 1 has nothing but
// "LOD1" and "LOD1（全ての属性）", and users have to be able to switch to the latter.
// The REST dataset list, MCP and the conversion to a generic dataset still have one item
// per LOD and texture: see DefaultPlateauDatasetItems.
//
// A generic dataset made from a PLATEAU dataset (sample data) keeps the CRS variants, with
// the same rule: GenericDataset.items returns the items of one CRS. See
// PlateauDatasetItemsOfEveryCrs and FilterGenericDatasetItems.
//
// A new axis is a variant only if it should be hidden from the default listing in the same
// way. If users should be able to pick it in VIEW, it is a choice and is listed as items.

// DefaultCrs is the CRS of the items returned when the caller does not ask for one.
// Switching the published 3D Tiles and MVT to JGD2024 means changing this value.
var DefaultCrs = CrsJgd2011

// FullAttributeSetIDSuffix is appended to the ID of an item that has every attribute,
// so that it can be paired with the default item of the same LOD and texture.
const FullAttributeSetIDSuffix = "_full"

// JGD2024IDSuffix is at the end of the ID of the JGD2024 item of use case data, whose JGD2011
// item has the same ID without it. VIEW pairs the two items by it.
const JGD2024IDSuffix = "_jgd2024"

// FilterPlateauDatasetItems returns the items of the given CRS and attribute set.
//
// A nil crs means DefaultCrs. Items without a CRS (neither 3D Tiles nor MVT) are always
// kept. An item of another CRS is never used in place of a missing one, since that would
// mix geoid models.
//
// A nil attributeSet returns the items of every attribute set. A full item is placed
// right after the default item it is paired with, wherever it is in the given items:
// VIEW shows the first item when a dataset is added, and it should be the light default
// item, not its full one. A full item that has no default item keeps its place.
func FilterPlateauDatasetItems(items []*PlateauDatasetItem, crs *Crs, attributeSet *AttributeSet) []*PlateauDatasetItem {
	targetCrs := DefaultCrs
	if crs != nil {
		targetCrs = *crs
	}

	res := make([]*PlateauDatasetItem, 0, len(items))
	for _, item := range items {
		if item == nil || item.Crs != nil && *item.Crs != targetCrs {
			continue
		}
		if attributeSet != nil && item.attributeSetOrDefault() != *attributeSet {
			continue
		}
		res = append(res, item)
	}

	if attributeSet != nil {
		return res
	}
	return pairFullItems(res, true)
}

// DefaultPlateauDatasetItems returns one item for each LOD and texture of the default
// CRS: the default item, or the full one when there is no default item to pair it with.
// It is for the lists that had one item per LOD and texture before the attribute set
// became a choice, and that keep doing so.
func DefaultPlateauDatasetItems(items []*PlateauDatasetItem) []*PlateauDatasetItem {
	return pairFullItems(FilterPlateauDatasetItems(items, nil, nil), false)
}

// pairFullItems moves every full item that is paired with a default item to right after
// that default item, or drops it when keepPaired is false. The other items keep their
// order. All the items must be of the same CRS, since the pair is found by the ID.
//
// Only an item that has an attribute set (3D Tiles) is paired with a full item. The ID
// does not have the format, so an MVT of the same LOD can have the ID that the default
// item would have.
func pairFullItems(items []*PlateauDatasetItem, keepPaired bool) []*PlateauDatasetItem {
	defaults := map[string]struct{}{}
	for _, item := range items {
		if item.AttributeSet != nil && *item.AttributeSet == AttributeSetDefault {
			defaults[item.ID.String()] = struct{}{}
		}
	}

	// keyed by the ID of the default item
	paired := map[string][]*PlateauDatasetItem{}
	for _, item := range items {
		if item.attributeSetOrDefault() != AttributeSetFull {
			continue
		}
		id := strings.TrimSuffix(item.ID.String(), FullAttributeSetIDSuffix)
		if _, ok := defaults[id]; ok {
			paired[id] = append(paired[id], item)
		}
	}

	res := make([]*PlateauDatasetItem, 0, len(items))
	for _, item := range items {
		id := item.ID.String()
		if item.attributeSetOrDefault() == AttributeSetFull {
			if _, ok := defaults[strings.TrimSuffix(id, FullAttributeSetIDSuffix)]; ok {
				continue
			}
		}
		res = append(res, item)
		if keepPaired && item.AttributeSet != nil {
			res = append(res, paired[id]...)
		}
	}
	return res
}

func (i *PlateauDatasetItem) attributeSetOrDefault() AttributeSet {
	if i.AttributeSet == nil {
		return AttributeSetDefault
	}
	return *i.AttributeSet
}

// PlateauDatasetItemsOfEveryCrs returns DefaultPlateauDatasetItems for every CRS: one item
// for each LOD and texture of each CRS. The items keep their order, so the items of a CRS
// are in the order that PlateauDataset.items gives for it, and an item without a CRS is at
// the same place in every CRS. VIEW shows the first item at first.
func PlateauDatasetItemsOfEveryCrs(items []*PlateauDatasetItem) []*PlateauDatasetItem {
	kept := map[*PlateauDatasetItem]struct{}{}
	for _, c := range AllCrs {
		for _, item := range pairFullItems(FilterPlateauDatasetItems(items, &c, nil), false) {
			kept[item] = struct{}{}
		}
	}

	res := make([]*PlateauDatasetItem, 0, len(kept))
	for _, item := range items {
		if _, ok := kept[item]; ok {
			res = append(res, item)
		}
	}
	return res
}

// FilterGenericDatasetItems returns the items of the given CRS, as FilterPlateauDatasetItems
// does: a nil crs means DefaultCrs, items without a CRS are always kept, and an item of
// another CRS is never used in place of a missing one.
//
// The generic datasets made from PLATEAU datasets (see PlateauDatasetToGenericDataset) and
// the use case data that has a JGD2024 version registered have items with a CRS. Use case
// data without one has no CRS, so it is returned for every CRS.
func FilterGenericDatasetItems(items []*GenericDatasetItem, crs *Crs) []*GenericDatasetItem {
	targetCrs := DefaultCrs
	if crs != nil {
		targetCrs = *crs
	}

	res := make([]*GenericDatasetItem, 0, len(items))
	for _, item := range items {
		if item == nil || item.Crs != nil && *item.Crs != targetCrs {
			continue
		}
		res = append(res, item)
	}
	return res
}

// DefaultDatasetItems returns the items of the dataset for a list that shows its data
// once (see DefaultPlateauDatasetItems): the items of the default CRS. Related datasets
// have no variants.
func DefaultDatasetItems(d Dataset) []DatasetItem {
	if g, ok := d.(*GenericDataset); ok && g != nil {
		items := FilterGenericDatasetItems(g.Items, nil)
		res := make([]DatasetItem, 0, len(items))
		for _, item := range items {
			res = append(res, item)
		}
		return res
	}

	p, ok := d.(*PlateauDataset)
	if !ok || p == nil {
		return d.GetItems()
	}
	items := DefaultPlateauDatasetItems(p.Items)
	res := make([]DatasetItem, 0, len(items))
	for _, item := range items {
		res = append(res, item)
	}
	return res
}
