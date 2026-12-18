package cmsintegrationcommon

import (
	cms "github.com/reearth/reearth-cms-api/go"
)

// TopLevelFieldIDs returns the IDs of the fields of an item that are out of its groups.
//
// A group field that has one of these IDs was saved by the wrong lookup that UseGroupFieldIDs
// describes: it is not a field of the group, and what reads the groups by field ID (the data
// catalog) does not see its value.
func TopLevelFieldIDs(item *cms.Item) map[string]struct{} {
	top := map[string]struct{}{}
	if item == nil {
		return top
	}
	for _, f := range item.Fields {
		if f != nil && f.Group == "" && f.ID != "" {
			top[f.ID] = struct{}{}
		}
	}
	return top
}

// UseGroupFieldIDs makes the group fields of an item update name their field by ID and not by
// key. base is the item as it is in CMS and tells the IDs. It changes fields in place.
//
// CMS looks a key up in the fields of the model before those of its groups. In a model that
// has a field of the same key in and out of its groups (area has "data" in both), a group
// field named by key is saved under the ID of the field out of the groups, where nothing
// reads it. A field named by ID alone is not looked up by key.
//
// CMS since reearth/reearth-cms#2012 looks a group field up in the schema of its group, so
// there a key is enough; an ID works with both.
//
// A field is left named by key when base does not tell its ID: the item has no group with
// that field yet, or the fields of that key have more than one ID. The IDs come from the item
// and not from the schema, which the CMS client does not return, so a group whose only field of
// the key was saved under the wrong ID cannot be told from a right one unless base also lists
// the field out of the groups.
func UseGroupFieldIDs(fields []*cms.Field, base *cms.Item) {
	if base == nil {
		return
	}

	top := TopLevelFieldIDs(base)

	byKey := map[string]string{}
	ambiguous := map[string]struct{}{}
	for _, f := range base.Fields {
		if f == nil || f.Group == "" || f.ID == "" || f.Key == "" {
			continue
		}
		if _, ok := top[f.ID]; ok {
			continue
		}
		if id, ok := byKey[f.Key]; ok && id != f.ID {
			ambiguous[f.Key] = struct{}{}
		}
		byKey[f.Key] = f.ID
	}

	// The groups of an item update are all of the same group field, so one ID for a key is the
	// ID for every group, the new ones too.
	for _, f := range fields {
		if f == nil || f.Group == "" || f.ID != "" || f.Key == "" {
			continue
		}
		if _, ok := ambiguous[f.Key]; ok {
			continue
		}
		if id, ok := byKey[f.Key]; ok {
			f.ID = id
			f.Key = ""
		}
	}
}
