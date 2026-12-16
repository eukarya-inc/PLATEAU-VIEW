package cmsintflow

import (
	"context"
	"testing"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/cmsintegration/cmsintegrationcommon"
	"github.com/eukarya-inc/PLATEAU-VIEW/server/plateaucms"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/reearth/reearth-cms-api/go/cmswebhook"
	"github.com/stretchr/testify/assert"
)

// tagToMap converts a status string to a map format that CMS API expects
func tagToMap(status cmsintegrationcommon.ConvertionStatus) map[string]any {
	return map[string]any{"name": string(status)}
}

func TestShouldCancelFlow(t *testing.T) {
	tests := []struct {
		name     string
		payload  *cmswebhook.Payload
		expected bool
	}{
		{
			name: "item.create event should not cancel",
			payload: &cmswebhook.Payload{
				Type: cmswebhook.EventItemCreate,
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						ID:             "item1",
						OriginalItemID: strPtr("main1"),
					},
				},
			},
			expected: false,
		},
		{
			name: "item.update on main item (no OriginalItemID) should not cancel",
			payload: &cmswebhook.Payload{
				Type: cmswebhook.EventItemUpdate,
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						ID:             "item1",
						OriginalItemID: nil,
					},
				},
			},
			expected: false,
		},
		{
			name: "item.update on metadata item with conv_status change to error should cancel",
			payload: &cmswebhook.Payload{
				Type: cmswebhook.EventItemUpdate,
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						ID:             "metadata1",
						OriginalItemID: strPtr("main1"),
						Fields: []*cms.Field{
							{ID: "field1", Key: "conv_status", Value: &cms.Tag{Name: string(cmsintegrationcommon.ConvertionStatusError)}},
						},
					},
					Changes: []cms.FieldChange{
						{
							ID:            "field1",
							PreviousValue: tagToMap(cmsintegrationcommon.ConvertionStatusRunning),
							CurrentValue:  tagToMap(cmsintegrationcommon.ConvertionStatusError),
						},
					},
				},
			},
			expected: true,
		},
		{
			name: "item.update on metadata item with qc_status change to success should cancel",
			payload: &cmswebhook.Payload{
				Type: cmswebhook.EventItemUpdate,
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						ID:             "metadata1",
						OriginalItemID: strPtr("main1"),
						Fields: []*cms.Field{
							{ID: "field1", Key: "qc_status", Value: &cms.Tag{Name: string(cmsintegrationcommon.ConvertionStatusSuccess)}},
						},
					},
					Changes: []cms.FieldChange{
						{
							ID:            "field1",
							PreviousValue: tagToMap(cmsintegrationcommon.ConvertionStatusRunning),
							CurrentValue:  tagToMap(cmsintegrationcommon.ConvertionStatusSuccess),
						},
					},
				},
			},
			expected: true,
		},
		{
			name: "item.update on metadata item with conv_status remaining running should not cancel",
			payload: &cmswebhook.Payload{
				Type: cmswebhook.EventItemUpdate,
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						ID:             "metadata1",
						OriginalItemID: strPtr("main1"),
						Fields: []*cms.Field{
							{ID: "field1", Key: "conv_status", Value: &cms.Tag{Name: string(cmsintegrationcommon.ConvertionStatusRunning)}},
						},
					},
					Changes: []cms.FieldChange{
						{
							ID:            "field1",
							PreviousValue: tagToMap(cmsintegrationcommon.ConvertionStatusNotStarted),
							CurrentValue:  tagToMap(cmsintegrationcommon.ConvertionStatusRunning),
						},
					},
				},
			},
			expected: false,
		},
		{
			name: "item.update on metadata item with unrelated field change should not cancel",
			payload: &cmswebhook.Payload{
				Type: cmswebhook.EventItemUpdate,
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						ID:             "metadata1",
						OriginalItemID: strPtr("main1"),
						Fields: []*cms.Field{
							{ID: "field1", Key: "some_other_field", Value: "value"},
						},
					},
					Changes: []cms.FieldChange{
						{
							ID:            "field1",
							PreviousValue: "old",
							CurrentValue:  "new",
						},
					},
				},
			},
			expected: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := shouldCancelFlow(tt.payload)
			assert.Equal(t, tt.expected, result)
		})
	}
}

func TestHasStatusChangeToNonRunning(t *testing.T) {
	tests := []struct {
		name     string
		payload  *cmswebhook.Payload
		fieldKey string
		expected bool
	}{
		{
			name: "field not found",
			payload: &cmswebhook.Payload{
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						Fields: []*cms.Field{},
					},
					Changes: []cms.FieldChange{},
				},
			},
			fieldKey: "conv_status",
			expected: false,
		},
		{
			name: "field found but no change",
			payload: &cmswebhook.Payload{
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						Fields: []*cms.Field{
							{ID: "field1", Key: "conv_status", Value: &cms.Tag{Name: string(cmsintegrationcommon.ConvertionStatusRunning)}},
						},
					},
					Changes: []cms.FieldChange{},
				},
			},
			fieldKey: "conv_status",
			expected: false,
		},
		{
			name: "changed to running should return false",
			payload: &cmswebhook.Payload{
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						Fields: []*cms.Field{
							{ID: "field1", Key: "conv_status", Value: &cms.Tag{Name: string(cmsintegrationcommon.ConvertionStatusRunning)}},
						},
					},
					Changes: []cms.FieldChange{
						{
							ID:            "field1",
							PreviousValue: tagToMap(cmsintegrationcommon.ConvertionStatusNotStarted),
							CurrentValue:  tagToMap(cmsintegrationcommon.ConvertionStatusRunning),
						},
					},
				},
			},
			fieldKey: "conv_status",
			expected: false,
		},
		{
			name: "changed to error should return true",
			payload: &cmswebhook.Payload{
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						Fields: []*cms.Field{
							{ID: "field1", Key: "conv_status", Value: &cms.Tag{Name: string(cmsintegrationcommon.ConvertionStatusError)}},
						},
					},
					Changes: []cms.FieldChange{
						{
							ID:            "field1",
							PreviousValue: tagToMap(cmsintegrationcommon.ConvertionStatusRunning),
							CurrentValue:  tagToMap(cmsintegrationcommon.ConvertionStatusError),
						},
					},
				},
			},
			fieldKey: "conv_status",
			expected: true,
		},
		{
			name: "changed to success should return true",
			payload: &cmswebhook.Payload{
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						Fields: []*cms.Field{
							{ID: "field1", Key: "qc_status", Value: &cms.Tag{Name: string(cmsintegrationcommon.ConvertionStatusSuccess)}},
						},
					},
					Changes: []cms.FieldChange{
						{
							ID:            "field1",
							PreviousValue: tagToMap(cmsintegrationcommon.ConvertionStatusRunning),
							CurrentValue:  tagToMap(cmsintegrationcommon.ConvertionStatusSuccess),
						},
					},
				},
			},
			fieldKey: "qc_status",
			expected: true,
		},
		{
			name: "changed to not started should return true",
			payload: &cmswebhook.Payload{
				ItemData: &cmswebhook.ItemData{
					Item: &cms.Item{
						Fields: []*cms.Field{
							{ID: "field1", Key: "conv_status", Value: &cms.Tag{Name: string(cmsintegrationcommon.ConvertionStatusNotStarted)}},
						},
					},
					Changes: []cms.FieldChange{
						{
							ID:            "field1",
							PreviousValue: tagToMap(cmsintegrationcommon.ConvertionStatusRunning),
							CurrentValue:  tagToMap(cmsintegrationcommon.ConvertionStatusNotStarted),
						},
					},
				},
			},
			fieldKey: "conv_status",
			expected: true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := hasStatusChangeToNonRunning(tt.payload, tt.fieldKey)
			assert.Equal(t, tt.expected, result)
		})
	}
}

func strPtr(s string) *string {
	return &s
}

// cancelCMS is a CMS with feature items and the item that holds the Flow runs.
type cancelCMS struct {
	*mockCMS
	runs     *runsCMS
	comments []string
}

func (c *cancelCMS) GetItemsPartiallyByKey(ctx context.Context, project, model string, page, perPage int, asset bool) (*cms.Items, error) {
	return c.runs.GetItemsPartiallyByKey(ctx, project, model, page, perPage, asset)
}

func (c *cancelCMS) UpdateItemWithVersion(ctx context.Context, id string, fields, metadataFields []*cms.Field, version string) (*cms.Item, error) {
	return c.runs.UpdateItemWithVersion(ctx, id, fields, metadataFields, version)
}

func (c *cancelCMS) CommentToItem(ctx context.Context, itemID, comment string) error {
	c.comments = append(c.comments, comment)
	return nil
}

type cancelFlow struct {
	Flow
	cancelled [][3]string
}

func (f *cancelFlow) Cancel(ctx context.Context, baseURL, runID, triggerID string) error {
	f.cancelled = append(f.cancelled, [3]string{baseURL, runID, triggerID})
	return nil
}

type noSpecPCMS struct{ PCMS }

func (noSpecPCMS) PlateauSpecs(context.Context) ([]plateaucms.PlateauSpec, error) { return nil, nil }

func TestHandleFlowCancellation(t *testing.T) {
	ctx := context.Background()
	payload := func() *cmswebhook.Payload {
		return &cmswebhook.Payload{
			Type: cmswebhook.EventItemUpdate,
			ItemData: &cmswebhook.ItemData{
				Item: &cms.Item{
					ID:             "metadata1",
					OriginalItemID: strPtr("main1"),
					Fields: []*cms.Field{
						{ID: "field1", Key: "qc_status", Value: &cms.Tag{Name: string(cmsintegrationcommon.ConvertionStatusNotStarted)}},
					},
				},
			},
		}
	}
	setup := func() (*Services, *cancelCMS, *cancelFlow) {
		c := &cancelCMS{mockCMS: initMockCMS(map[string]*cms.Item{"main1": {ID: "main1"}}, nil), runs: &runsCMS{}}
		f := &cancelFlow{}
		return &Services{CMS: c, Flow: f, PCMS: noSpecPCMS{}, SystemProject: "sys"}, c, f
	}

	t.Run("no stored run", func(t *testing.T) {
		s, c, f := setup()
		assert.NoError(t, s.SaveFlowRun(ctx, "other", FlowRun{RunID: "r0", TriggerID: "t0"}))

		cancelled, err := handleFlowCancellation(ctx, s, &Config{FlowBaseURL: "https://flow"}, payload())
		assert.NoError(t, err)
		assert.False(t, cancelled)
		assert.Empty(t, f.cancelled)
		assert.Empty(t, c.comments)
		assert.Len(t, c.runs.runs(t), 1)
	})

	t.Run("stored run", func(t *testing.T) {
		s, c, f := setup()
		assert.NoError(t, s.SaveFlowRun(ctx, "other", FlowRun{RunID: "r0", TriggerID: "t0"}))
		assert.NoError(t, s.SaveFlowRun(ctx, "main1", FlowRun{RunID: "r1", TriggerID: "t1"}))

		cancelled, err := handleFlowCancellation(ctx, s, &Config{FlowBaseURL: "https://flow"}, payload())
		assert.NoError(t, err)
		assert.True(t, cancelled)
		assert.Equal(t, [][3]string{{"https://flow", "r1", "t1"}}, f.cancelled)
		assert.Len(t, c.comments, 1)
		// only the cancelled run is removed
		runs := c.runs.runs(t)
		assert.Len(t, runs, 1)
		assert.Equal(t, "r0", runs["other"].RunID)
	})

	// the status change is handled as a normal update when the runs cannot be read
	t.Run("runs unavailable", func(t *testing.T) {
		s, _, f := setup()
		s.SystemProject = ""

		cancelled, err := handleFlowCancellation(ctx, s, &Config{}, payload())
		assert.NoError(t, err)
		assert.False(t, cancelled)
		assert.Empty(t, f.cancelled)
	})
}
