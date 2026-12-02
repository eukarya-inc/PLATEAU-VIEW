package cmsintsetup

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/cmsintegration/cmsintegrationcommon"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/reearth/reearth-cms-api/go/cmswebhook"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestHandleCitySetupWebhook(t *testing.T) {
	csv := map[string]any{"id": "csv", "url": "https://example.com/cities.csv"}

	tests := []struct {
		name     string
		modelKey string
		modelID  string
		fields   []*cms.Field
		jobErr   error
		// the CMS does not take the status (e.g. the select has no such option)
		statusIgnored bool
		wantArgs      []string
		// status written to the workspaces item, in order
		wantStatus []CitySetupStatus
		wantCSV    string
		// comments posted to the workspaces item; -1 means one per status change
		wantComments int
		wantErr      bool
	}{
		{
			name:     "start the job",
			modelKey: workspacesModel,
			modelID:  "workspaces",
			fields: []*cms.Field{
				{Key: "project_id", Type: "text", Value: "prj"},
				{Key: "city_csv", Type: "asset", Value: csv},
			},
			wantArgs: []string{
				"setup-city-items",
				"-project", "prj",
				"-system-project", "system",
				"-file", "https://example.com/cities.csv",
				"-report-item", "item",
			},
			wantStatus: []CitySetupStatus{CitySetupStatusRunning},
			wantCSV:    "csv",
		},
		{
			name:     "already started",
			modelKey: workspacesModel,
			modelID:  "workspaces",
			fields: []*cms.Field{
				{Key: "project_id", Type: "text", Value: "prj"},
				{Key: "city_csv", Type: "asset", Value: csv},
				{Key: "city_setup_status", Type: "tag", Value: map[string]any{"name": "完了"}},
			},
		},
		{
			name:     "status cleared to start again with the same CSV",
			modelKey: workspacesModel,
			modelID:  "workspaces",
			fields: []*cms.Field{
				{Key: "project_id", Type: "text", Value: "prj"},
				{Key: "city_csv", Type: "asset", Value: csv},
				{Key: "city_setup_csv", Type: "text", Value: "csv"},
			},
			wantArgs: []string{
				"setup-city-items",
				"-project", "prj",
				"-system-project", "system",
				"-file", "https://example.com/cities.csv",
				"-report-item", "item",
			},
			wantStatus: []CitySetupStatus{CitySetupStatusRunning},
			wantCSV:    "csv",
		},
		{
			name:     "status not taken by the CMS",
			modelKey: workspacesModel,
			modelID:  "workspaces",
			fields: []*cms.Field{
				{Key: "project_id", Type: "text", Value: "prj"},
				{Key: "city_csv", Type: "asset", Value: csv},
			},
			statusIgnored: true,
			wantStatus:    []CitySetupStatus{CitySetupStatusRunning, CitySetupStatusError},
			wantCSV:       "csv",
			wantComments:  1,
			wantErr:       true,
		},
		{
			name:     "no CSV",
			modelKey: workspacesModel,
			modelID:  "workspaces",
			fields: []*cms.Field{
				{Key: "project_id", Type: "text", Value: "prj"},
			},
		},
		{
			name:     "no project ID",
			modelKey: workspacesModel,
			modelID:  "workspaces",
			fields: []*cms.Field{
				{Key: "city_csv", Type: "asset", Value: csv},
			},
			wantStatus: []CitySetupStatus{CitySetupStatusError},
			wantCSV:    "csv",
		},
		{
			name:     "job fails to start",
			modelKey: workspacesModel,
			modelID:  "workspaces",
			fields: []*cms.Field{
				{Key: "project_id", Type: "text", Value: "prj"},
				{Key: "city_csv", Type: "asset", Value: csv},
			},
			jobErr: errors.New("denied"),
			wantArgs: []string{
				"setup-city-items",
				"-project", "prj",
				"-system-project", "system",
				"-file", "https://example.com/cities.csv",
				"-report-item", "item",
			},
			wantStatus: []CitySetupStatus{CitySetupStatusRunning, CitySetupStatusError},
			wantCSV:    "csv",
			wantErr:    true,
		},
		{
			name:     "workspaces model of another project",
			modelKey: workspacesModel,
			modelID:  "other",
		},
		{
			name:     "other model",
			modelKey: "plateau-city",
			modelID:  "city",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			citySetupFailedAt = map[string]time.Time{}
			if tt.wantComments == 0 {
				tt.wantComments = len(tt.wantStatus)
			}
			// the item as the CMS keeps it; the status is in the metadata
			var fields, meta []*cms.Field
			for _, f := range tt.fields {
				if f.Key == citySetupStatusField {
					meta = append(meta, f)
				} else {
					fields = append(fields, f)
				}
			}
			var gotArgs []string
			var gotStatus []CitySetupStatus
			var gotCSV string
			var gotComments int

			s := &Services{
				SystemProject: "system",
				CMS: &cmsintegrationcommon.CMSMock{
					MockGetModelByKey: func(ctx context.Context, projectID, key string) (*cms.Model, error) {
						assert.Equal(t, "system", projectID)
						assert.Equal(t, workspacesModel, key)
						return &cms.Model{ID: "workspaces", Key: workspacesModel}, nil
					},
					MockGetItem: func(ctx context.Context, id string, asset bool) (*cms.Item, error) {
						return &cms.Item{ID: id, Fields: fields, MetadataFields: meta}, nil
					},
					MockUpdateItem: func(ctx context.Context, id string, updates []*cms.Field, metadataFields []*cms.Field) (*cms.Item, error) {
						assert.Equal(t, "item", id)
						item := &cms.Item{Fields: updates, MetadataFields: metadataFields}
						f := item.MetadataFieldByKey(citySetupStatusField)
						require.NotNil(t, f, "the status is written to the metadata")
						assert.Equal(t, "tag", f.Type)
						gotStatus = append(gotStatus, CitySetupStatus(*f.GetValue().String()))
						if f := item.FieldByKey(citySetupCSVField); f != nil {
							gotCSV = *f.GetValue().String()
						}
						fields = append(fields, updates...)
						if !tt.statusIgnored {
							// the CMS keeps a tag as an object with its name
							meta = []*cms.Field{{Key: citySetupStatusField, Type: "tag", Value: map[string]any{"name": *f.GetValue().String()}}}
						}
						return item, nil
					},
					MockCommentToItem: func(ctx context.Context, id, content string) error {
						assert.Equal(t, "item", id)
						assert.NotEmpty(t, content)
						gotComments++
						return nil
					},
				},
				RunJob: func(ctx context.Context, args []string) error {
					gotArgs = args
					return tt.jobErr
				},
			}

			err := handleCitySetupWebhook(context.Background(), s, &cmswebhook.Payload{
				Type: cmswebhook.EventItemUpdate,
				ItemData: &cmswebhook.ItemData{
					Item:  &cms.Item{ID: "item"},
					Model: &cms.Model{ID: tt.modelID, Key: tt.modelKey},
				},
			})

			if tt.wantErr {
				assert.Error(t, err)
			} else {
				assert.NoError(t, err)
			}
			assert.Equal(t, tt.wantArgs, gotArgs)
			assert.Equal(t, tt.wantStatus, gotStatus)
			assert.Equal(t, tt.wantCSV, gotCSV)
			assert.Equal(t, tt.wantComments, gotComments)
		})
	}
}

func TestHandleCitySetupWebhook_Concurrent(t *testing.T) {
	csv := map[string]any{"id": "csv", "url": "https://example.com/cities.csv"}

	var mu sync.Mutex
	status := ""
	jobs := 0
	citySetupFailedAt = map[string]time.Time{}

	s := &Services{
		SystemProject: "system",
		CMS: &cmsintegrationcommon.CMSMock{
			MockGetModelByKey: func(ctx context.Context, projectID, key string) (*cms.Model, error) {
				return &cms.Model{ID: "workspaces", Key: workspacesModel}, nil
			},
			MockGetItem: func(ctx context.Context, id string, asset bool) (*cms.Item, error) {
				mu.Lock()
				defer mu.Unlock()
				item := &cms.Item{ID: id, Fields: []*cms.Field{
					{Key: "project_id", Type: "text", Value: "prj"},
					{Key: "city_csv", Type: "asset", Value: csv},
				}}
				if status != "" {
					item.MetadataFields = []*cms.Field{{Key: citySetupStatusField, Type: "tag", Value: map[string]any{"name": status}}}
				}
				return item, nil
			},
			MockUpdateItem: func(ctx context.Context, id string, fields []*cms.Field, metadataFields []*cms.Field) (*cms.Item, error) {
				mu.Lock()
				defer mu.Unlock()
				item := &cms.Item{Fields: fields, MetadataFields: metadataFields}
				if f := item.MetadataFieldByKey(citySetupStatusField); f != nil {
					status = *f.GetValue().String()
				}
				return item, nil
			},
			MockCommentToItem: func(ctx context.Context, id, content string) error {
				return nil
			},
		},
		RunJob: func(ctx context.Context, args []string) error {
			mu.Lock()
			defer mu.Unlock()
			jobs++
			return nil
		},
	}

	payload := &cmswebhook.Payload{
		Type: cmswebhook.EventItemUpdate,
		ItemData: &cmswebhook.ItemData{
			Item:  &cms.Item{ID: "item"},
			Model: &cms.Model{ID: "workspaces", Key: workspacesModel},
		},
	}

	var wg sync.WaitGroup
	for range 10 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			assert.NoError(t, handleCitySetupWebhook(context.Background(), s, payload))
		}()
	}
	wg.Wait()

	assert.Equal(t, 1, jobs)
}

// When the CMS does not keep the status, the webhooks the server's own writes cause read an
// empty status again. They must not write and comment again and again.
func TestHandleCitySetupWebhook_StatusDropped(t *testing.T) {
	citySetupFailedAt = map[string]time.Time{}
	csv := map[string]any{"id": "csv", "url": "https://example.com/cities.csv"}
	updates, comments, jobs := 0, 0, 0
	s := &Services{
		SystemProject: "system",
		CMS: &cmsintegrationcommon.CMSMock{
			MockGetModelByKey: func(ctx context.Context, projectID, key string) (*cms.Model, error) {
				return &cms.Model{ID: "workspaces", Key: workspacesModel}, nil
			},
			MockGetItem: func(ctx context.Context, id string, asset bool) (*cms.Item, error) {
				// no project_id, and the status never stays
				return &cms.Item{ID: id, Fields: []*cms.Field{{Key: "city_csv", Type: "asset", Value: csv}}}, nil
			},
			MockUpdateItem: func(ctx context.Context, id string, fields, metadataFields []*cms.Field) (*cms.Item, error) {
				updates++
				return &cms.Item{}, nil
			},
			MockCommentToItem: func(ctx context.Context, id, content string) error {
				comments++
				return nil
			},
		},
		RunJob: func(ctx context.Context, args []string) error {
			jobs++
			return nil
		},
	}
	payload := &cmswebhook.Payload{
		Type: cmswebhook.EventItemUpdate,
		ItemData: &cmswebhook.ItemData{
			Item:  &cms.Item{ID: "item"},
			Model: &cms.Model{ID: "workspaces", Key: workspacesModel},
		},
	}
	for range 5 {
		assert.NoError(t, handleCitySetupWebhook(context.Background(), s, payload))
	}
	assert.Equal(t, 1, updates)
	assert.Equal(t, 1, comments)
	assert.Equal(t, 0, jobs)
}

func TestReportCitySetup(t *testing.T) {
	var got *cms.Item
	var comment string
	c := &cmsintegrationcommon.CMSMock{
		MockUpdateItem: func(ctx context.Context, id string, fields []*cms.Field, metadataFields []*cms.Field) (*cms.Item, error) {
			got = &cms.Item{ID: id, Fields: fields, MetadataFields: metadataFields}
			return got, nil
		},
		MockCommentToItem: func(ctx context.Context, id, content string) error {
			assert.Equal(t, "item", id)
			comment = content
			return nil
		},
	}

	res := &SetupCityItemsResult{Created: []string{"千代田区"}}

	require.NoError(t, ReportCitySetup(context.Background(), c, "item", res, nil))
	assert.Equal(t, "item", got.ID)
	assert.Equal(t, string(CitySetupStatusDone), *got.MetadataFieldByKey(citySetupStatusField).GetValue().String())
	assert.Equal(t, "都市アイテムの作成が完了しました。\n"+res.String(), comment)
	// the status is set, so the update does not start the setup again
	assert.Nil(t, got.FieldByKey(citySetupCSVField))

	require.NoError(t, ReportCitySetup(context.Background(), c, "item", res, errors.New("boom")))
	assert.Equal(t, string(CitySetupStatusError), *got.MetadataFieldByKey(citySetupStatusField).GetValue().String())
	assert.Equal(t, "都市アイテムの作成に失敗しました。\n"+res.String()+"\nboom", comment)
}
