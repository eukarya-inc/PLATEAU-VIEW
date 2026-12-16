package cmsintflow

import (
	"context"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/cmsintegration/cmsintegrationcommon"
	"github.com/eukarya-inc/PLATEAU-VIEW/server/plateaucms"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/reearth/reearth-cms-api/go/cmswebhook"
	"github.com/reearth/reearthx/log"
	"github.com/samber/lo"
)

// shouldCancelFlow checks if the webhook payload indicates a status change that should cancel the Flow job.
// Returns true only for item.update events on metadata items where conv_status or qc_status changed to non-running.
func shouldCancelFlow(w *cmswebhook.Payload) bool {
	// Only item.update events
	if w.Type != cmswebhook.EventItemUpdate {
		return false
	}

	// Only metadata items (those with OriginalItemID)
	if w.ItemData.Item.OriginalItemID == nil {
		return false
	}

	// Check if conv_status or qc_status changed to non-running
	return hasStatusChangeToNonRunning(w, "conv_status") ||
		hasStatusChangeToNonRunning(w, "qc_status")
}

// hasStatusChangeToNonRunning checks if a status field changed to a non-running status.
// The field must have changed and the current value must not be "running" (実行中).
func hasStatusChangeToNonRunning(w *cmswebhook.Payload, fieldKey string) bool {
	// w.ItemData.Item is a metadata item, so we need to use FieldByKey instead of MetadataFieldByKey
	field := w.ItemData.Item.FieldByKey(fieldKey)
	if field == nil {
		return false
	}

	change, ok := lo.Find(w.ItemData.Changes, func(c cms.FieldChange) bool {
		return c.ID == field.ID
	})
	if !ok {
		return false
	}

	// Check the current value - if it's not "running", this is a cancellation trigger
	currValue := change.GetCurrentValue()
	if currValue == nil {
		return false
	}

	// Check if it's a tag
	currTag := currValue.Tag()
	if currTag != nil {
		return currTag.Name != string(cmsintegrationcommon.ConvertionStatusRunning)
	}

	// Check if it's a string (some CMSes may return string instead of tag)
	currStr := currValue.String()
	if currStr != nil {
		return *currStr != string(cmsintegrationcommon.ConvertionStatusRunning)
	}

	return false
}

// handleFlowCancellation cancels the Flow job for the given item.
// It reports whether a stored Flow run was found and handled. When there is no
// stored run, nothing is running, so the caller should treat the event as a
// normal update (e.g. a status reset to 未実行 to re-run).
func handleFlowCancellation(ctx context.Context, s *Services, conf *Config, w *cmswebhook.Payload) (bool, error) {
	log.Infofc(ctx, "handling flow cancellation: itemID=%s", w.ItemData.Item.ID)

	mainItem, err := s.GetMainItemWithMetadata(ctx, w.ItemData.Item)
	if err != nil {
		log.Errorfc(ctx, "failed to get main item with metadata: %v", err)
		return false, err
	}

	featureItem := cmsintegrationcommon.FeatureItemFrom(mainItem)
	if featureItem == nil {
		log.Infofc(ctx, "not a feature item, skipping cancellation: itemID=%s", mainItem.ID)
		return false, nil
	}

	run, err := s.FlowRunOf(ctx, mainItem.ID)
	if err != nil {
		// the status change must go through even when the runs cannot be read
		log.Warnfc(ctx, "failed to get the flow run, skipping cancellation: itemID=%s, err=%v", mainItem.ID, err)
		return false, nil
	}
	if run == nil || run.RunID == "" || run.TriggerID == "" {
		log.Infofc(ctx, "no flow run in progress, skipping cancellation: itemID=%s", mainItem.ID)
		return false, nil
	}

	log.Infofc(ctx, "cancelling flow job: itemID=%s, runID=%s, triggerID=%s", mainItem.ID, run.RunID, run.TriggerID)

	// Get plateau specs to determine the correct Flow URL
	specs, err := s.PCMS.PlateauSpecs(ctx)
	if err != nil {
		log.Warnfc(ctx, "failed to get plateau specs, using default flow url: %v", err)
	}

	// Determine Flow base URL
	flowBaseURL := conf.FlowBaseURL
	specv := featureItem.SpecMajorVersionInt()
	if specv > 0 && specs != nil {
		spec := plateaucms.PlateauSpecList(specs).FindByVersion(specv)
		if spec != nil {
			flowBaseURL = spec.GetEffectiveFlowURL(conf.FlowBaseURL)
		}
	}

	// Cancel the Flow job
	if err := s.Flow.Cancel(ctx, flowBaseURL, run.RunID, run.TriggerID); err != nil {
		log.Warnfc(ctx, "failed to cancel flow job: %v", err)
		// Don't return error - cancellation failure should not block user operations
	} else {
		log.Infofc(ctx, "flow job cancelled successfully: runID=%s", run.RunID)
	}

	// Clear the run
	if err := s.ClearFlowRun(ctx, mainItem.ID, run.RunID); err != nil {
		log.Warnfc(ctx, "failed to clear flow run id: %v", err)
	}

	// Add a comment to notify about the cancellation
	_ = s.CMS.CommentToItem(ctx, mainItem.ID, "Flowジョブをキャンセルしました。")

	return true, nil
}
