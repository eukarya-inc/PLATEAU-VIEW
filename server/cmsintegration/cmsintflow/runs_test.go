package cmsintflow

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strconv"
	"sync"
	"testing"
	"time"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/cmsintegration/cmsintegrationcommon"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/stretchr/testify/assert"
)

// runsCMS is a CMS with the one item that holds the Flow runs. Like the CMS, it gives the item
// a new version at every update and refuses an update made with an older one.
type runsCMS struct {
	cms.Interface
	mu        sync.Mutex
	value     string
	version   int
	conflicts int
	noItem    bool
	noVersion bool
	noField   bool
	// fail500 is the number of updates to answer 500 to, and fail400 answers 400 to all
	fail500 int
	fail400 bool
	updates int
}

func (c *runsCMS) GetItemsPartiallyByKey(ctx context.Context, project, model string, page, perPage int, asset bool) (*cms.Items, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if project != "sys" || model != flowRunsModel {
		return nil, fmt.Errorf("unexpected model: %s/%s", project, model)
	}
	if c.noItem {
		return &cms.Items{}, nil
	}
	return &cms.Items{Items: []cms.Item{{
		ID:      "runs",
		Version: c.itemVersion(),
		Fields:  []*cms.Field{{Key: flowRunsField, Type: "textArea", Value: c.value}},
	}}}, nil
}

func (c *runsCMS) UpdateItemWithVersion(ctx context.Context, id string, fields, metadataFields []*cms.Field, version string) (*cms.Item, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.updates++
	if c.fail500 > 0 {
		c.fail500--
		return nil, errors.New(`failed to update an item: failed to request: code=500, body={"error":"internal server error"}`)
	}
	if c.fail400 {
		return nil, errors.New(`failed to update an item: failed to request: code=400, body={"error":"bad"}`)
	}
	if version != c.itemVersion() {
		c.conflicts++
		return nil, fmt.Errorf("failed to update an item: %w", cms.ErrConflict)
	}
	c.value = fields[0].Value.(string)
	c.version++
	if c.noField {
		return &cms.Item{ID: id}, nil
	}
	return &cms.Item{ID: id, Fields: []*cms.Field{{Key: flowRunsField, Type: "textArea", Value: c.value}}}, nil
}

func (c *runsCMS) itemVersion() string {
	if c.noVersion {
		return ""
	}
	return strconv.Itoa(c.version)
}

func (c *runsCMS) runs(t *testing.T) flowRuns {
	c.mu.Lock()
	defer c.mu.Unlock()
	res := flowRuns{}
	if c.value != "" {
		assert.NoError(t, json.Unmarshal([]byte(c.value), &res))
	}
	return res
}

func TestFlowRuns(t *testing.T) {
	ctx := context.Background()
	c := &runsCMS{}
	s := &Services{CMS: c, SystemProject: "sys"}

	r, err := s.FlowRunOf(ctx, "a")
	assert.NoError(t, err)
	assert.Nil(t, r)

	assert.NoError(t, s.SaveFlowRun(ctx, "a", FlowRun{RunID: "r1", TriggerID: "t", Type: "conv", CRS: "JGD2024"}))
	assert.NoError(t, s.SaveFlowRun(ctx, "b", FlowRun{RunID: "r2", TriggerID: "t"}))
	r, err = s.FlowRunOf(ctx, "a")
	assert.NoError(t, err)
	assert.Equal(t, "r1", r.RunID)
	assert.Equal(t, "JGD2024", r.CRS)
	assert.False(t, r.StartedAt.IsZero())

	// the result of an older run does not remove the run started after it
	assert.NoError(t, s.SaveFlowRun(ctx, "a", FlowRun{RunID: "r3", TriggerID: "t"}))
	version := c.version
	assert.NoError(t, s.ClearFlowRun(ctx, "a", "r1"))
	assert.Equal(t, version, c.version, "nothing is written when nothing changes")
	assert.Equal(t, "r3", c.runs(t)["a"].RunID)

	assert.NoError(t, s.ClearFlowRun(ctx, "a", "r3"))
	// nor does a result without a run ID
	assert.NoError(t, s.ClearFlowRun(ctx, "b", ""))
	assert.Equal(t, "r2", c.runs(t)["b"].RunID)
	assert.NoError(t, s.ClearFlowRun(ctx, "b", "r2"))
	assert.Empty(t, c.runs(t))
}

func TestFlowRuns_Concurrent(t *testing.T) {
	ctx := context.Background()
	c := &runsCMS{}
	s := &Services{CMS: c, SystemProject: "sys"}

	// fewer writers than flowRunsAttempts, so that none of them can run out of attempts
	const n = flowRunsAttempts - 2
	var wg sync.WaitGroup
	errs := make([]error, n)
	for i := range n {
		wg.Add(1)
		go func() {
			defer wg.Done()
			errs[i] = s.SaveFlowRun(ctx, fmt.Sprintf("item%d", i), FlowRun{RunID: fmt.Sprintf("r%d", i), TriggerID: "t"})
		}()
	}
	wg.Wait()
	for _, err := range errs {
		assert.NoError(t, err)
	}

	// no run is lost, even though the writers collided
	runs := c.runs(t)
	assert.Len(t, runs, n)
	for i := range n {
		assert.Equal(t, fmt.Sprintf("r%d", i), runs[fmt.Sprintf("item%d", i)].RunID)
	}
}

func TestFlowRuns_Expired(t *testing.T) {
	ctx := context.Background()
	old, _ := json.Marshal(flowRuns{"lost": {RunID: "r0", TriggerID: "t", StartedAt: time.Now().Add(-flowRunTTL - time.Hour)}})
	c := &runsCMS{value: string(old)}
	s := &Services{CMS: c, SystemProject: "sys"}

	assert.NoError(t, s.SaveFlowRun(ctx, "a", FlowRun{RunID: "r1", TriggerID: "t"}))
	runs := c.runs(t)
	assert.Len(t, runs, 1)
	assert.Equal(t, "r1", runs["a"].RunID)
}

func TestFlowRuns_Unavailable(t *testing.T) {
	ctx := context.Background()

	// no system project: the CMS is not called at all
	s := &Services{}
	assert.ErrorIs(t, s.SaveFlowRun(ctx, "a", FlowRun{RunID: "r"}), ErrFlowRunsUnavailable)
	_, err := s.FlowRunOf(ctx, "a")
	assert.ErrorIs(t, err, ErrFlowRunsUnavailable)

	// the model has no item
	s = &Services{CMS: &runsCMS{noItem: true}, SystemProject: "sys"}
	assert.ErrorIs(t, s.SaveFlowRun(ctx, "a", FlowRun{RunID: "r"}), ErrFlowRunsUnavailable)

	// the item has no version: the update would not be checked, so it is not made
	c := &runsCMS{noVersion: true}
	s = &Services{CMS: c, SystemProject: "sys"}
	assert.ErrorIs(t, s.SaveFlowRun(ctx, "a", FlowRun{RunID: "r"}), ErrFlowRunsUnavailable)
	assert.Empty(t, c.value)

	// the model has no field for the runs: the CMS accepts the update without saving anything
	s = &Services{CMS: &runsCMS{noField: true}, SystemProject: "sys"}
	assert.ErrorIs(t, s.SaveFlowRun(ctx, "a", FlowRun{RunID: "r"}), ErrFlowRunsUnavailable)

	// the field is not JSON: it is not overwritten
	c = &runsCMS{value: "broken"}
	s = &Services{CMS: c, SystemProject: "sys"}
	assert.ErrorIs(t, s.SaveFlowRun(ctx, "a", FlowRun{RunID: "r"}), ErrFlowRunsUnavailable)
	assert.Equal(t, "broken", c.value)
}

// The result of a run removes that run and no other, whatever the result is.
func TestReceiveResultFromFlow_ForgetsRun(t *testing.T) {
	ctx := context.Background()
	c := &cancelCMS{mockCMS: initMockCMS(map[string]*cms.Item{"item": {ID: "item"}}, nil), runs: &runsCMS{}}
	s := &Services{CMS: c, PCMS: failingPCMS{}, SystemProject: "sys"}
	conf := &Config{Secret: "secret"}
	id := ID{ItemID: "item", ProjectID: "prj", FeatureType: "bldg", Type: cmsintegrationcommon.ReqTypeQC}
	assert.NoError(t, s.SaveFlowRun(ctx, "item", FlowRun{RunID: "r1", TriggerID: "t"}))
	assert.NoError(t, s.SaveFlowRun(ctx, "other", FlowRun{RunID: "r0", TriggerID: "t"}))

	// the result of another run of the item
	assert.NoError(t, receiveResultFromFlow(ctx, s, conf, FlowResult{ID: id.Sign(conf.Secret), RunID: "old", Status: "failed"}))
	assert.Len(t, c.runs.runs(t), 2)

	// a result that fails to be handled
	assert.Error(t, receiveResultFromFlow(ctx, s, conf, FlowResult{ID: id.Sign(conf.Secret), RunID: "r1", Status: "succeeded"}))
	runs := c.runs.runs(t)
	assert.Len(t, runs, 1)
	assert.Equal(t, "r0", runs["other"].RunID)
}

// The CMS answers 500 when two updates of the item run at the same time.
func TestFlowRuns_RetriesServerError(t *testing.T) {
	ctx := context.Background()
	c := &runsCMS{fail500: 2}
	s := &Services{CMS: c, SystemProject: "sys"}
	assert.NoError(t, s.SaveFlowRun(ctx, "a", FlowRun{RunID: "r1", TriggerID: "t"}))
	assert.Equal(t, "r1", c.runs(t)["a"].RunID)
	assert.Equal(t, 3, c.updates)

	// another error is not retried
	c = &runsCMS{fail400: true}
	s = &Services{CMS: c, SystemProject: "sys"}
	assert.ErrorContains(t, s.SaveFlowRun(ctx, "a", FlowRun{RunID: "r1", TriggerID: "t"}), "code=400")
	assert.Equal(t, 1, c.updates)
}
