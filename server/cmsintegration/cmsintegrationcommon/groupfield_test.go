package cmsintegrationcommon

import (
	"testing"

	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/stretchr/testify/assert"
)

func TestUseGroupFieldIDs(t *testing.T) {
	// the area model: "data" and "desc" are keys both in and out of the groups
	base := &cms.Item{
		Fields: []*cms.Field{
			{ID: "top-data", Key: "data", Type: "asset", Value: []any{}},
			{ID: "top-desc", Key: "desc", Type: "textArea", Value: "d"},
			{ID: "top-items", Key: "items", Type: "group", Value: []any{"g1"}},
			{ID: "grp-data", Key: "data", Group: "g1", Type: "asset", Value: []any{"a1"}},
			{ID: "grp-key", Key: "key", Group: "g1", Type: "text", Value: "area_Zone"},
			// saved by an update that named the group field by key
			{ID: "top-data", Key: "data", Group: "g1", Type: "asset", Value: []any{"a1", "a2"}},
		},
	}

	fields := []*cms.Field{
		{Key: "items", Type: "group", Value: []string{"g1", "g2"}},
		{Key: "data", Group: "g1", Type: "asset", Value: []string{"a1", "a2"}},
		{Key: "key", Group: "g1", Type: "text", Value: "area_Zone"},
		// a field that the group does not have yet
		{Key: "desc", Group: "g1", Type: "textArea", Value: "x"},
		// a new group
		{Key: "data", Group: "g2", Type: "asset", Value: []string{"a3"}},
		{Key: "key", Group: "g2", Type: "text", Value: "area_Other"},
		{Key: "dic", Type: "textArea", Value: "{}"},
	}
	UseGroupFieldIDs(fields, base)

	assert.Equal(t, []*cms.Field{
		{Key: "items", Type: "group", Value: []string{"g1", "g2"}},
		{ID: "grp-data", Group: "g1", Type: "asset", Value: []string{"a1", "a2"}},
		{ID: "grp-key", Group: "g1", Type: "text", Value: "area_Zone"},
		{Key: "desc", Group: "g1", Type: "textArea", Value: "x"},
		{ID: "grp-data", Group: "g2", Type: "asset", Value: []string{"a3"}},
		{ID: "grp-key", Group: "g2", Type: "text", Value: "area_Other"},
		{Key: "dic", Type: "textArea", Value: "{}"},
	}, fields)
}

func TestUseGroupFieldIDs_Unknown(t *testing.T) {
	fields := func() []*cms.Field {
		return []*cms.Field{
			{Key: "data", Group: "g1", Type: "asset", Value: []string{"a1"}},
		}
	}

	// no base item
	f := fields()
	UseGroupFieldIDs(f, nil)
	assert.Equal(t, fields(), f)

	// an item without groups
	f = fields()
	UseGroupFieldIDs(f, &cms.Item{Fields: []*cms.Field{{ID: "top-data", Key: "data", Type: "asset"}}})
	assert.Equal(t, fields(), f)

	// the only field of the key in the groups was saved under the ID of the field out of them
	f = fields()
	UseGroupFieldIDs(f, &cms.Item{Fields: []*cms.Field{
		{ID: "top-data", Key: "data", Type: "asset"},
		{ID: "top-data", Key: "data", Group: "g1", Type: "asset"},
		{ID: "grp-key", Key: "key", Group: "g1", Type: "text"},
	}})
	assert.Equal(t, fields(), f)

	// the fields of the key have two IDs: base does not list the field out of the groups, so
	// the one saved under its ID cannot be told from the right one
	f = fields()
	UseGroupFieldIDs(f, &cms.Item{Fields: []*cms.Field{
		{ID: "grp-data", Key: "data", Group: "g1", Type: "asset"},
		{ID: "top-data", Key: "data", Group: "g1", Type: "asset"},
	}})
	assert.Equal(t, fields(), f)
}
