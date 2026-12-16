package cmsintflow

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"math/rand/v2"
	"strings"
	"time"

	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/reearth/reearthx/log"
)

// The Flow runs in progress are kept in one text field of one item in the system project, as a
// JSON object keyed by the ID of the feature item, so that the feature models of every project do
// not need fields for them.
//
// Setup: the system project needs the model flowRunsModel with a text area field flowRunsField
// and exactly one item (the first one is used); nothing is created here. Until then, and with a
// CMS that does not check the version of an update yet, the runs are not recorded reliably and
// cancellation does nothing, which is how it was when the runs were kept on the feature items.
//
// Known limits, accepted because a run is only a note for cancellation:
//   - A run that ends before it is saved (its result arrives first) stays until flowRunTTL, and
//     changing the status of its item then tries to cancel a finished run once.
//   - Under more concurrent writers than flowRunsAttempts allows for, some writes are given up
//     and only logged.
//   - The CMS keeps every version of the item, so the field is kept small (runs in progress only).
const (
	flowRunsModel = "plateau-flow-runs"
	flowRunsField = "runs"
	// flowRunTTL drops the runs whose result never came (e.g. the job was lost in Flow), so
	// that they do not stay in the field forever.
	flowRunTTL = 7 * 24 * time.Hour
	// Every writer reads the field, changes it and writes it back with the version it read, and
	// starts over when someone else wrote in between (409).
	flowRunsAttempts = 8
)

// ErrFlowRunsUnavailable is returned when the item that holds the Flow runs cannot be used.
var ErrFlowRunsUnavailable = errors.New("flow runs are not available")

// FlowRun is a Flow job requested for a feature item and not finished yet.
type FlowRun struct {
	RunID     string    `json:"runId"`
	TriggerID string    `json:"triggerId"`
	Type      string    `json:"type,omitempty"`
	CRS       string    `json:"crs,omitempty"`
	StartedAt time.Time `json:"startedAt"`
}

type flowRuns map[string]FlowRun

// FlowRunOf returns the Flow run in progress of the feature item, or nil when there is none.
func (s *Services) FlowRunOf(ctx context.Context, itemID string) (*FlowRun, error) {
	_, runs, err := s.readFlowRuns(ctx)
	if err != nil {
		return nil, err
	}
	if r, ok := runs[itemID]; ok {
		return &r, nil
	}
	return nil, nil
}

// SaveFlowRun records the Flow run of the feature item, replacing the one recorded before.
func (s *Services) SaveFlowRun(ctx context.Context, itemID string, run FlowRun) error {
	if run.StartedAt.IsZero() {
		run.StartedAt = time.Now()
	}
	return s.updateFlowRuns(ctx, func(runs flowRuns) bool {
		runs[itemID] = run
		return true
	})
}

// ClearFlowRun removes the Flow run of the feature item, only when it is the run of the run ID,
// so that the result of an older run does not remove the run started after it. Nothing is
// removed without a run ID; a run that cannot be matched is dropped after flowRunTTL.
func (s *Services) ClearFlowRun(ctx context.Context, itemID, runID string) error {
	if runID == "" {
		return nil
	}
	return s.updateFlowRuns(ctx, func(runs flowRuns) bool {
		r, ok := runs[itemID]
		if !ok || r.RunID != runID {
			return false
		}
		delete(runs, itemID)
		return true
	})
}

// forgetFlowRun is ClearFlowRun for the end of a run. Failing to clear it is only logged: the run
// is a note for cancellation and must not make the result of Flow fail to be received. A run
// left behind is dropped after flowRunTTL.
func (s *Services) forgetFlowRun(ctx context.Context, itemID, runID string) {
	if err := s.ClearFlowRun(ctx, itemID, runID); err != nil {
		log.Warnfc(ctx, "cmsintflow: failed to clear the flow run: itemID=%s, runID=%s, err=%v", itemID, runID, err)
	}
}

// updateFlowRuns applies f to the runs and writes them back when f reports a change.
func (s *Services) updateFlowRuns(ctx context.Context, f func(flowRuns) bool) error {
	for i := 0; ; i++ {
		item, runs, err := s.readFlowRuns(ctx)
		if err != nil {
			return err
		}

		changed := f(runs)
		now := time.Now()
		for id, r := range runs {
			if now.Sub(r.StartedAt) > flowRunTTL {
				delete(runs, id)
				changed = true
			}
		}
		if !changed {
			return nil
		}

		b, err := json.Marshal(runs)
		if err != nil {
			return fmt.Errorf("failed to marshal flow runs: %w", err)
		}
		// the write fails with 409 when the item is not at the version that was read
		updated, err := s.CMS.UpdateItemWithVersion(ctx, item.ID, []*cms.Field{
			{Key: flowRunsField, Type: "textArea", Value: string(b)},
		}, nil, item.Version)
		if err == nil {
			// the CMS ignores a field that the model does not have and still answers 200
			if updated != nil && updated.FieldByKey(flowRunsField) == nil {
				return fmt.Errorf("%w: the %s model has no %s field", ErrFlowRunsUnavailable, flowRunsModel, flowRunsField)
			}
			return nil
		}
		// The CMS also answers 500 when two updates of the item run at the same time (seen in
		// production), so that is retried like 409. The client gives the status only as text.
		retryable := errors.Is(err, cms.ErrConflict) || strings.Contains(err.Error(), "code=500")
		if !retryable || i+1 >= flowRunsAttempts {
			return fmt.Errorf("failed to update flow runs: %w", err)
		}

		// someone else wrote first: read again after a short random wait, so that the writers
		// that collided do not collide again
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(time.Duration(50+rand.IntN(200*(i+1))) * time.Millisecond):
		}
	}
}

func (s *Services) readFlowRuns(ctx context.Context) (*cms.Item, flowRuns, error) {
	if s.SystemProject == "" {
		return nil, nil, fmt.Errorf("%w: no system project", ErrFlowRunsUnavailable)
	}
	items, err := s.CMS.GetItemsPartiallyByKey(ctx, s.SystemProject, flowRunsModel, 1, 1, false)
	if err != nil {
		return nil, nil, fmt.Errorf("%w: failed to get the %s item: %w", ErrFlowRunsUnavailable, flowRunsModel, err)
	}
	if items == nil || len(items.Items) == 0 {
		return nil, nil, fmt.Errorf("%w: the %s model has no item", ErrFlowRunsUnavailable, flowRunsModel)
	}
	item := &items.Items[0]
	// without a version the update would not be checked and would overwrite the runs written
	// by others in between
	if item.Version == "" {
		return nil, nil, fmt.Errorf("%w: the %s item has no version", ErrFlowRunsUnavailable, flowRunsModel)
	}

	runs := flowRuns{}
	if v := item.FieldByKey(flowRunsField).GetValue().String(); v != nil && *v != "" {
		if err := json.Unmarshal([]byte(*v), &runs); err != nil {
			return nil, nil, fmt.Errorf("%w: the %s field is not valid: %w", ErrFlowRunsUnavailable, flowRunsField, err)
		}
	}
	return item, runs, nil
}
