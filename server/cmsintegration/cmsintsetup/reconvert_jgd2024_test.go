package cmsintsetup

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/cmsintegration/cmsintegrationcommon"
	"github.com/eukarya-inc/PLATEAU-VIEW/server/cmsintegration/cmsintflow"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/stretchr/testify/assert"
	"golang.org/x/oauth2"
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

func TestReconverterStart(t *testing.T) {
	const conflict = `failed to request to flow: failed to send request: status=500, body={"error":"(NoSuchTransaction) Transaction with { txnNumber: 1 } has been aborted."}`

	// replies holds, per item, the messages of the refusals returned before the conversion starts
	newServer := func(t *testing.T, replies map[string][]string) (*reconverter, map[string]int, *int32) {
		var mu sync.Mutex
		calls := map[string]int{}
		var running, overlapped int32
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
			if atomic.AddInt32(&running, 1) > 1 {
				atomic.StoreInt32(&overlapped, 1)
			}
			defer atomic.AddInt32(&running, -1)
			time.Sleep(5 * time.Millisecond)

			var body cmsintflow.ReconvertRequest
			assert.NoError(t, json.NewDecoder(req.Body).Decode(&body))
			mu.Lock()
			n := calls[body.ItemID]
			calls[body.ItemID]++
			mu.Unlock()

			res := cmsintflow.ReconvertResult{Started: true}
			if r := replies[body.ItemID]; n < len(r) {
				res = cmsintflow.ReconvertResult{Message: r[n]}
			}
			assert.NoError(t, json.NewEncoder(w).Encode(res))
		}))
		t.Cleanup(srv.Close)
		return &reconverter{
			http: srv.Client(),
			inp: ReconvertJGD2024Input{
				ServerURL:      srv.URL,
				Token:          oauth2.StaticTokenSource(&oauth2.Token{AccessToken: "t"}),
				StartRetries:   2,
				StartRetryWait: time.Millisecond,
			},
		}, calls, &overlapped
	}

	t.Run("requests one at a time and retries conflicts", func(t *testing.T) {
		r, calls, overlapped := newServer(t, map[string][]string{"a": {conflict, conflict}})
		var wg sync.WaitGroup
		errs := make([]error, 4)
		for i, id := range []string{"a", "b", "c", "d"} {
			wg.Add(1)
			go func() {
				defer wg.Done()
				errs[i] = r.start(context.Background(), ReconvertTarget{ItemID: id})
			}()
		}
		wg.Wait()
		for _, err := range errs {
			assert.NoError(t, err)
		}
		assert.Equal(t, map[string]int{"a": 3, "b": 1, "c": 1, "d": 1}, calls)
		assert.Zero(t, atomic.LoadInt32(overlapped))
	})

	t.Run("gives up after the retries", func(t *testing.T) {
		r, calls, _ := newServer(t, map[string][]string{"a": {conflict, conflict, conflict}})
		err := r.start(context.Background(), ReconvertTarget{ItemID: "a"})
		assert.ErrorContains(t, err, "NoSuchTransaction")
		assert.Equal(t, 3, calls["a"])
	})

	t.Run("does not request once the run is stopped", func(t *testing.T) {
		r, calls, _ := newServer(t, nil)
		stopCtx, stop := context.WithCancel(context.Background())
		r.stopCtx = stopCtx
		stop()
		assert.ErrorIs(t, r.start(context.Background(), ReconvertTarget{ItemID: "a"}), errStartGivenUp)
		_, ok := r.convert(context.Background(), ReconvertTarget{ItemID: "a"})
		assert.False(t, ok)
		assert.Zero(t, calls["a"])
	})

	t.Run("does not retry other failures", func(t *testing.T) {
		r, calls, _ := newServer(t, map[string][]string{"a": {"qc or conversion is running"}})
		err := r.start(context.Background(), ReconvertTarget{ItemID: "a"})
		assert.ErrorContains(t, err, "not started")
		assert.Equal(t, 1, calls["a"])
	})
}

func TestDataAssetURLs(t *testing.T) {
	asset := func(u string) map[string]any { return map[string]any{"url": u} }
	item := &cms.Item{Fields: []*cms.Field{
		{ID: "grp-data", Key: "data", Group: "g1", Value: []any{asset("a_mvt.zip")}},
		{ID: "top-data", Key: "data", Value: []any{asset("b_mvt.zip")}},
		// saved under the ID of the data field out of the groups: not delivered
		{ID: "top-data", Key: "data", Group: "g1", Value: []any{asset("a_mvt.zip"), asset("a_mvt_jgd2024.zip")}},
		{ID: "grp-key", Key: "key", Group: "g1", Value: "area_Zone"},
	}}
	assert.Equal(t, []string{"a_mvt.zip", "b_mvt.zip"}, dataAssetURLs(item))
}
