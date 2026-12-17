package datacatalog

import (
	"context"
	"os"
	"path/filepath"
	"sync"
	"testing"
	"time"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/datacatalogv3"
	"github.com/eukarya-inc/PLATEAU-VIEW/server/datacatalog/plateauapi"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// countingReader counts the loads of each project.
type countingReader struct {
	*datacatalogv3.FileRepoReader
	mu    sync.Mutex
	loads map[string]int
	fail  map[string]bool
}

func (r *countingReader) Load(ctx context.Context, project string) (*plateauapi.InMemoryRepoContext, error) {
	r.mu.Lock()
	r.loads[project]++
	fail := r.fail[project]
	r.mu.Unlock()
	if fail {
		return nil, assert.AnError
	}
	return r.FileRepoReader.Load(ctx, project)
}

func (r *countingReader) count(project string) int {
	r.mu.Lock()
	defer r.mu.Unlock()
	return r.loads[project]
}

// An instance loads the projects of the cache that have changed, without the update-cache API.
func TestReposHandler_ReloadFromCacheIfChanged(t *testing.T) {
	dir := t.TempDir()
	write := func(project string, modTime time.Time) {
		t.Helper()
		p := filepath.Join(dir, "repo_"+project+".json")
		require.NoError(t, os.WriteFile(p, []byte(`{"name":"`+project+`"}`), 0644))
		require.NoError(t, os.Chtimes(p, modTime, modTime))
	}
	now := time.Now()
	write("p1", now)
	write("p2", now)

	reader := &countingReader{FileRepoReader: datacatalogv3.NewFileRepoReader(dir), loads: map[string]int{}, fail: map[string]bool{}}
	h := &ReposHandler{cacheURL: dir, reposv3: datacatalogv3.NewRepos(nil), cacheReader: reader, cacheVersions: map[string]string{}}
	require.NoError(t, h.InitFromCache(t.Context(), dir))
	assert.ElementsMatch(t, []string{"p1", "p2"}, h.reposv3.Projects())
	assert.Equal(t, []int{1, 1}, []int{reader.count("p1"), reader.count("p2")})

	// check runs the check as a request does and waits for it to end
	check := func() {
		t.Helper()
		h.cacheMu.Lock()
		h.cacheCheckedAt = time.Time{}
		h.cacheMu.Unlock()
		h.reloadFromCacheIfChanged()
		require.Eventually(t, func() bool {
			h.cacheMu.Lock()
			defer h.cacheMu.Unlock()
			return !h.cacheChecking && !h.cacheCheckedAt.IsZero()
		}, 5*time.Second, 5*time.Millisecond)
	}

	// nothing is loaded while the cache is the same
	check()
	assert.Equal(t, []int{1, 1}, []int{reader.count("p1"), reader.count("p2")})

	// only the project written again and the project added are loaded
	write("p1", now.Add(time.Hour))
	write("p3", now)
	check()
	assert.ElementsMatch(t, []string{"p1", "p2", "p3"}, h.reposv3.Projects())
	assert.Equal(t, []int{2, 1, 1}, []int{reader.count("p1"), reader.count("p2"), reader.count("p3")})

	// a project that failed to be loaded is loaded by the next check, and the update-cache API
	// loads what has changed too
	write("p2", now.Add(time.Hour))
	reader.fail["p2"] = true
	check()
	assert.Equal(t, 2, reader.count("p2"))
	reader.fail["p2"] = false
	require.NoError(t, h.UpdateCache(t.Context()))
	assert.Equal(t, 3, reader.count("p2"))
	check()
	assert.Equal(t, []int{2, 3, 1}, []int{reader.count("p1"), reader.count("p2"), reader.count("p3")})

	// the cache is not looked at again within the interval: the check does not even start
	write("p4", now)
	h.reloadFromCacheIfChanged()
	h.cacheMu.Lock()
	checking := h.cacheChecking
	h.cacheMu.Unlock()
	assert.False(t, checking)
	assert.Equal(t, 0, reader.count("p4"))

	// loads at the same time run one after another and load a project once
	h2 := &ReposHandler{cacheURL: dir, reposv3: datacatalogv3.NewRepos(nil), cacheReader: reader, cacheVersions: map[string]string{}}
	var wg sync.WaitGroup
	for range 4 {
		wg.Go(func() { assert.NoError(t, h2.loadFromCache(context.Background(), dir)) })
	}
	wg.Wait()
	assert.Equal(t, 1, reader.count("p4"))
}

func TestReposHandler_ReloadFromCacheIfChanged_NoCache(t *testing.T) {
	h := &ReposHandler{}
	h.reloadFromCacheIfChanged()
	assert.False(t, h.cacheChecking)
	assert.Nil(t, h.cacheReader)
}
