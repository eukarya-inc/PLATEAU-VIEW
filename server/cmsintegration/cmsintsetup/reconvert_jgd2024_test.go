package cmsintsetup

import (
	"testing"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/cmsintegration/cmsintegrationcommon"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/stretchr/testify/assert"
)

func TestReconvertSkipReason(t *testing.T) {
	const (
		t2011 = "https://example.com/x_tran_3dtiles_lod1.zip"
		t2024 = "https://example.com/x_tran_3dtiles_lod1_jgd2024.zip"
		m2011 = "https://example.com/x_tran_mvt_lod1.zip"
		m2024 = "https://example.com/x_tran_mvt_lod1_jgd2024.zip"
	)
	candidate := func(citygml bool, data ...string) reconvertCandidate {
		var fields []*cms.Field
		if citygml {
			fields = append(fields, &cms.Field{Key: "citygml", Value: map[string]any{"id": "c", "url": "https://example.com/x_citygml.zip"}})
		}
		values := make([]any, 0, len(data))
		for _, u := range data {
			values = append(values, map[string]any{"url": u})
		}
		fields = append(fields, &cms.Field{Key: "data", Value: values})
		// spec 3 makes every item that passes the checks of the assets stop at skipOldSpec
		return reconvertCandidate{
			item: &cms.Item{ID: "i", Fields: fields},
			city: &cmsintegrationcommon.CityItem{Spec: "第3.5版"},
		}
	}

	assert.Equal(t, skipNoCityGML, reconvertSkipReason(candidate(false, t2011), nil, nil))
	assert.Equal(t, skipNoData, reconvertSkipReason(candidate(true), nil, nil))
	assert.Equal(t, skipAlreadyJGD2024, reconvertSkipReason(candidate(true, t2011, t2024, m2011, m2024), nil, nil))
	assert.Equal(t, skipAlreadyJGD2024, reconvertSkipReason(candidate(true, t2011, t2024), nil, nil))

	// the 3D Tiles were converted before MVT got a JGD2024 version
	assert.Equal(t, skipOldSpec, reconvertSkipReason(candidate(true, t2011, t2024, m2011), nil, nil))
	// MVT only
	assert.Equal(t, skipOldSpec, reconvertSkipReason(candidate(true, m2011), nil, nil))
	assert.Equal(t, skipOldSpec, reconvertSkipReason(candidate(true, t2011, m2011), nil, nil))
}
