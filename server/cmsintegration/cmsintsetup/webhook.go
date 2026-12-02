package cmsintsetup

import (
	"context"
	"fmt"
	"net/http"
	"sync"
	"time"

	run "cloud.google.com/go/run/apiv2"
	"cloud.google.com/go/run/apiv2/runpb"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/reearth/reearth-cms-api/go/cmswebhook"
	"github.com/reearth/reearthx/log"
	"google.golang.org/protobuf/types/known/durationpb"
)

const (
	workspacesModel      = "workspaces"
	citySetupCSVField    = "city_setup_csv"
	citySetupStatusField = "city_setup_status"
	// citySetupJobTimeout covers a full year of cities, which takes a few thousand CMS requests.
	citySetupJobTimeout = 3 * time.Hour
)

type CitySetupStatus string

const (
	CitySetupStatusRunning CitySetupStatus = "実行中"
	CitySetupStatusDone    CitySetupStatus = "完了"
	CitySetupStatusError   CitySetupStatus = "エラー"
)

// citySetupLock serializes reading a workspaces item and writing its status, so that
// close webhooks for the same item in this process start only one job.
var citySetupLock sync.Mutex

// citySetupRetryInterval is how long an item whose setup was attempted but not started is
// not tried again in this process, so that a status the CMS does not keep cannot make the
// webhooks the attempt causes start it again and again.
const citySetupRetryInterval = 10 * time.Minute

var citySetupFailedAt = map[string]time.Time{}

// WorkspaceCitySetup is the part of a workspaces item in the system project that drives the city setup.
type WorkspaceCitySetup struct {
	ID        string           `cms:"id"`
	ProjectID string           `cms:"project_id,text"`
	CityCSV   *cms.PublicAsset `cms:"city_csv,asset"`
	// Status is the status of the setup, a tag in the metadata. The setup starts when it is
	// empty, so clearing it starts the setup again, with the CSV in city_csv.
	Status *cms.Tag `cms:"city_setup_status,tag,metadata"`
	// SetupCSV is the ID of the city CSV asset the setup was last started for. It is a record
	// for people and does not decide whether the setup starts.
	SetupCSV string `cms:"city_setup_csv,text"`
}

// WebhookHandler starts the city setup when a city CSV is attached to a workspaces item in the system project.
func WebhookHandler(conf Config) (cmswebhook.Handler, error) {
	if conf.JobName == "" {
		return func(*http.Request, *cmswebhook.Payload) error { return nil }, nil
	}

	s, err := NewServices(conf)
	if err != nil {
		return nil, err
	}

	return func(req *http.Request, w *cmswebhook.Payload) error {
		ctx := log.WithPrefixMessage(req.Context(), "cmsintsetup: city setup webhook: ")
		return handleCitySetupWebhook(ctx, s, w)
	}, nil
}

func handleCitySetupWebhook(ctx context.Context, s *Services, w *cmswebhook.Payload) error {
	if w == nil || w.Type != cmswebhook.EventItemCreate && w.Type != cmswebhook.EventItemUpdate {
		return nil
	}
	if w.ItemData == nil || w.ItemData.Item == nil || w.ItemData.Model == nil || w.ItemData.Model.Key != workspacesModel {
		return nil
	}

	// other projects may have a model with the same key
	model, err := s.CMS.GetModelByKey(ctx, s.SystemProject, workspacesModel)
	if err != nil {
		return fmt.Errorf("failed to get workspaces model: %w", err)
	}
	if model.ID != w.ItemData.Model.ID {
		return nil
	}

	citySetupLock.Lock()
	defer citySetupLock.Unlock()

	raw, err := s.CMS.GetItem(ctx, w.ItemData.Item.ID, true)
	if err != nil {
		return fmt.Errorf("failed to get workspaces item: %w", err)
	}

	item := WorkspaceCitySetup{}
	raw.Unmarshal(&item)

	// The status the server writes comes back as webhooks too. They stop here because the
	// status is set. Clearing the status starts the setup again.
	if item.CityCSV == nil || item.CityCSV.ID == "" || item.status() != "" {
		return nil
	}
	if t, ok := citySetupFailedAt[item.ID]; ok && time.Since(t) < citySetupRetryInterval {
		return nil
	}
	// Every write below sends a webhook back. If the status does not stay (the field key
	// differs, so the CMS drops it), that webhook reads an empty status again; the item is
	// not tried again for a while, so this cannot loop. A successful start clears it.
	citySetupFailedAt[item.ID] = time.Now()

	if item.ProjectID == "" {
		return updateCitySetup(ctx, s.CMS, item.ID, item.CityCSV.ID, CitySetupStatusError, "project_id が設定されていません。")
	}
	if item.CityCSV.URL == "" {
		return updateCitySetup(ctx, s.CMS, item.ID, item.CityCSV.ID, CitySetupStatusError, "city_csv のURLを取得できませんでした。")
	}

	// The CMS rejects a select value that is not one of its options, and drops a field whose
	// key the model does not have.
	if err := updateCitySetup(ctx, s.CMS, item.ID, item.CityCSV.ID, CitySetupStatusRunning, ""); err != nil {
		log.Errorfc(ctx, "cmsintsetup: city setup of %s is not started: %v", item.ID, err)
		return err
	}

	// Starting a job while the status stays empty would start one on every later webhook,
	// so the job runs only once the status is confirmed.
	if err := confirmCitySetupStatus(ctx, s.CMS, item.ID, CitySetupStatusRunning); err != nil {
		log.Errorfc(ctx, "cmsintsetup: city setup of %s is not started: %v", item.ID, err)
		// The status may have been written though it could not be read back. Leave エラー
		// with a comment instead of 実行中 with no job.
		_ = updateCitySetup(ctx, s.CMS, item.ID, "", CitySetupStatusError, fmt.Sprintf("都市アイテムの作成を開始できませんでした: %v", err))
		return err
	}
	delete(citySetupFailedAt, item.ID)

	// the job still starts when the comment fails, since the status already says 実行中
	if err := s.CMS.CommentToItem(ctx, item.ID, "都市アイテムの作成を開始しました。"); err != nil {
		log.Warnfc(ctx, "cmsintsetup: failed to comment to workspaces item %s: %v", item.ID, err)
	}

	args := []string{
		"setup-city-items",
		"-project", item.ProjectID,
		"-system-project", s.SystemProject,
		"-file", item.CityCSV.URL,
		"-report-item", item.ID,
	}

	log.Infofc(ctx, "run job: %v", args)
	if err := s.RunJob(ctx, args); err != nil {
		_ = updateCitySetup(ctx, s.CMS, item.ID, item.CityCSV.ID, CitySetupStatusError, fmt.Sprintf("ジョブを起動できませんでした: %v", err))
		return fmt.Errorf("failed to run job: %w", err)
	}

	return nil
}

// ReportCitySetup writes the status of setup-city-items to the workspaces item that started it, and comments the result.
func ReportCitySetup(ctx context.Context, c cms.Interface, itemID string, res *SetupCityItemsResult, setupErr error) error {
	status, msg := CitySetupStatusDone, "都市アイテムの作成が完了しました。"
	if setupErr != nil {
		status, msg = CitySetupStatusError, "都市アイテムの作成に失敗しました。"
	}
	if res != nil {
		msg += "\n" + res.String()
	}
	if setupErr != nil {
		msg += "\n" + setupErr.Error()
	}

	return updateCitySetup(ctx, c, itemID, "", status, msg)
}

// confirmCitySetupStatus reads the status of a workspaces item back, since the CMS drops a
// field whose key the schema does not have without an error.
func confirmCitySetupStatus(ctx context.Context, c cms.Interface, itemID string, want CitySetupStatus) error {
	raw, err := c.GetItem(ctx, itemID, false)
	if err != nil {
		return fmt.Errorf("failed to get workspaces item: %w", err)
	}
	item := WorkspaceCitySetup{}
	raw.Unmarshal(&item)
	if got := item.status(); got != string(want) {
		return fmt.Errorf("%s is %q after writing %q: check that the metadata field exists and has the tag", citySetupStatusField, got, want)
	}
	return nil
}

func (i WorkspaceCitySetup) status() string {
	if i.Status == nil {
		return ""
	}
	return i.Status.Name
}

// updateCitySetup updates the status of a workspaces item, and the setup CSV when csvID is not empty.
// msg is posted as a comment on the item, so the item keeps the history of every run.
func updateCitySetup(ctx context.Context, c cms.Interface, itemID, csvID string, status CitySetupStatus, msg string) error {
	// the status is a tag in the metadata, set by its name
	metadataFields := []*cms.Field{
		{Key: citySetupStatusField, Type: "tag", Value: string(status)},
	}
	var fields []*cms.Field
	if csvID != "" {
		fields = append(fields, &cms.Field{Key: citySetupCSVField, Type: "text", Value: csvID})
	}

	if _, err := c.UpdateItem(ctx, itemID, fields, metadataFields); err != nil {
		return fmt.Errorf("failed to update workspaces item: %w", err)
	}

	if msg != "" {
		if err := c.CommentToItem(ctx, itemID, msg); err != nil {
			return fmt.Errorf("failed to comment to workspaces item: %w", err)
		}
	}
	return nil
}

func cloudRunJobRunner(jobName string) func(context.Context, []string) error {
	return func(ctx context.Context, args []string) error {
		client, err := run.NewJobsClient(ctx)
		if err != nil {
			return fmt.Errorf("failed to create run client: %w", err)
		}
		defer func() { _ = client.Close() }()

		_, err = client.RunJob(ctx, &runpb.RunJobRequest{
			Name: jobName,
			Overrides: &runpb.RunJobRequest_Overrides{
				ContainerOverrides: []*runpb.RunJobRequest_Overrides_ContainerOverride{
					{Args: args},
				},
				Timeout: durationpb.New(citySetupJobTimeout),
			},
		})
		return err
	}
}
