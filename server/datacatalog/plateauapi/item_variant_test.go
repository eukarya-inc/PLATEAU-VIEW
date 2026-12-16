package plateauapi

import (
	"context"
	"testing"

	"github.com/samber/lo"
	"github.com/stretchr/testify/assert"
)

func TestFilterPlateauDatasetItems(t *testing.T) {
	item := func(id string, crs *Crs, set *AttributeSet) *PlateauDatasetItem {
		return &PlateauDatasetItem{ID: ID(id), Crs: crs, AttributeSet: set}
	}
	j2011, j2024 := lo.ToPtr(CrsJgd2011), lo.ToPtr(CrsJgd2024)
	def, full := lo.ToPtr(AttributeSetDefault), lo.ToPtr(AttributeSetFull)

	items := []*PlateauDatasetItem{
		item("lod1", j2011, def),
		item("lod1_full", j2011, full),
		// only the full item exists for LOD2 in JGD2011
		item("lod2_full", j2011, full),
		item("lod1_jgd2024", j2024, def),
		item("lod1_jgd2024_full", j2024, full),
		item("mvt", nil, nil),
		// an item from before the variants were introduced
		item("legacy", nil, nil),
	}
	ids := func(items []*PlateauDatasetItem) []string {
		return lo.Map(items, func(i *PlateauDatasetItem, _ int) string { return i.ID.String() })
	}

	// every attribute set is returned unless one is asked for
	assert.Equal(t, []string{"lod1", "lod1_full", "lod2_full", "mvt", "legacy"}, ids(FilterPlateauDatasetItems(items, nil, nil)))
	// a list that shows the data once has the full item only where there is no default one
	assert.Equal(t, []string{"lod1", "lod2_full", "mvt", "legacy"}, ids(DefaultPlateauDatasetItems(items)))
	assert.Equal(t, []string{"lod1", "mvt", "legacy"}, ids(FilterPlateauDatasetItems(items, nil, def)))
	assert.Equal(t, []string{"lod1_full", "lod2_full"}, ids(FilterPlateauDatasetItems(items, j2011, full)))
	assert.Equal(t, []string{"lod1_jgd2024", "lod1_jgd2024_full", "mvt", "legacy"}, ids(FilterPlateauDatasetItems(items, j2024, nil)))
	assert.Equal(t, []string{"lod1_jgd2024_full"}, ids(FilterPlateauDatasetItems(items, j2024, full)))

	// a full item comes right after its default item even when the assets are in another
	// order, so that the first item, which VIEW shows at first, is not the full one
	assert.Equal(t, []string{"lod1", "lod1_full", "lod2_no_texture", "lod2_full"}, ids(FilterPlateauDatasetItems([]*PlateauDatasetItem{
		item("lod1_full", j2011, full),
		item("lod1", j2011, def),
		item("lod2_no_texture", j2011, def),
		item("lod2_full", j2011, full),
	}, nil, nil)))

	// an MVT that has the ID of the default item is not paired with the full item
	mvtAndFull := []*PlateauDatasetItem{item("lod1_full", j2011, full), item("lod1", j2011, nil)}
	assert.Equal(t, []string{"lod1_full", "lod1"}, ids(FilterPlateauDatasetItems(mvtAndFull, nil, nil)))
	assert.Equal(t, []string{"lod1_full", "lod1"}, ids(DefaultPlateauDatasetItems(mvtAndFull)))

	// JGD2011 items are never returned in place of missing JGD2024 ones
	assert.Equal(t, []string{"mvt"}, ids(FilterPlateauDatasetItems([]*PlateauDatasetItem{item("lod2", j2011, def), item("mvt", nil, nil)}, j2024, nil)))
}

func TestPlateauDatasetResolver_Items(t *testing.T) {
	r := &plateauDatasetResolver{}
	d := &PlateauDataset{Items: []*PlateauDatasetItem{
		{ID: "lod2", Crs: lo.ToPtr(CrsJgd2011), AttributeSet: lo.ToPtr(AttributeSetDefault)},
		{ID: "lod2_full", Crs: lo.ToPtr(CrsJgd2011), AttributeSet: lo.ToPtr(AttributeSetFull)},
		{ID: "lod2_jgd2024", Crs: lo.ToPtr(CrsJgd2024), AttributeSet: lo.ToPtr(AttributeSetDefault)},
	}}

	items, err := r.Items(context.Background(), d, nil, nil)
	assert.NoError(t, err)
	assert.Equal(t, []*PlateauDatasetItem{d.Items[0], d.Items[1]}, items)

	all, err := r.AllItems(context.Background(), d)
	assert.NoError(t, err)
	assert.Equal(t, d.Items, all)
}
