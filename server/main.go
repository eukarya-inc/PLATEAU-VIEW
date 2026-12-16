package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"net/http"
	"os"
	"reflect"
	"runtime"
	"runtime/debug"
	"slices"
	"strings"
	"time"

	"github.com/eukarya-inc/PLATEAU-VIEW/server/plateaucms"
	"github.com/eukarya-inc/PLATEAU-VIEW/server/putil"
	"github.com/eukarya-inc/PLATEAU-VIEW/server/tool"
	"github.com/go-playground/validator/v10"
	"github.com/k0kubun/pp/v3"
	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"
	glog "github.com/labstack/gommon/log"
	cms "github.com/reearth/reearth-cms-api/go"
	"github.com/reearth/reearth-cms-api/go/cmswebhook"
	"github.com/reearth/reearthx/appx"
	"github.com/reearth/reearthx/log"
	"github.com/reearth/reearthx/rerror"
	"github.com/samber/lo"
	"golang.org/x/net/http2"
)

func init() {
	pp.ColoringEnabled = false
}

func main() {
	// コマンドライン引数の定義
	var (
		generateDatacatalog = flag.String("generate-datacatalog", "", "Generate datacatalog cache for specified project (e.g., plateau-2024) and exit")
		outputToStdout      = flag.Bool("stdout", false, "Output JSON to stdout instead of file (use with --generate-datacatalog)")
		outputURL           = flag.String("output", "", "Output cache to specified URL (gs://bucket/path for GCS)")
		updateCacheURL      = flag.String("update-cache-url", "", "URL to call update-cache API after generation (e.g., https://example.com/datacatalog/update-cache)")
		exportAssetIndex    = flag.String("export-asset-index", "", "Export the CMS asset index (NDJSON, one row per asset UUID) for specified projects and exit")
		sourceURL           = flag.String("source", "", "Datacatalog cache to read (gs://bucket/path or local dir) instead of CMS (use with --export-asset-index)")
		help                = flag.Bool("help", false, "Show help message")
	)

	// 既存のtoolコマンド用の処理を保持
	if len(os.Args) > 1 && !strings.HasPrefix(os.Args[1], "-") {
		conf := lo.Must(NewConfig())
		tool.Main(&tool.Config{
			CMS_BaseURL:       conf.CMS_BaseURL,
			CMS_Token:         conf.CMS_Token,
			CMS_SystemProject: conf.CMS_SystemProject,
		}, os.Args[1:])
		return
	}

	// --generate-datacatalog が値なしで指定された場合の前処理
	// (次の引数が -- で始まるか、最後の引数の場合は "all" を補完)
	preprocessArgs()

	flag.Parse()

	if *help {
		printHelp()
		os.Exit(0)
	}

	// 標準出力モードの場合は早めにログ出力先を変更
	if (*generateDatacatalog != "" || *exportAssetIndex != "") && *outputToStdout {
		log.SetOutput(os.Stderr)
	}

	// --generate-datacatalog / --export-asset-index フラグが明示的に指定されたかチェック
	generateDatacatalogSet := false
	exportAssetIndexSet := false
	flag.Visit(func(f *flag.Flag) {
		switch f.Name {
		case "generate-datacatalog":
			generateDatacatalogSet = true
		case "export-asset-index":
			exportAssetIndexSet = true
		}
	})

	conf := lo.Must(NewConfig())

	// アセットインデックス出力モードの場合
	if exportAssetIndexSet {
		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Minute)
		defer cancel()

		exporter := NewAssetIndexExporter(conf, AssetIndexExporterOptions{
			Projects:       parseProjectsFlag(*exportAssetIndex),
			SourceURL:      strings.TrimSpace(*sourceURL),
			OutputURL:      *outputURL,
			OutputToStdout: *outputToStdout,
		})
		if err := exporter.Export(ctx); err != nil {
			log.Fatalf("Failed to export asset index: %v", err)
		}
		os.Exit(0)
	}

	// データカタログ生成モードの場合
	if generateDatacatalogSet {
		var projects []string
		projectValue := strings.TrimSpace(*generateDatacatalog)

		// 空文字列または "all" の場合は全v3プロジェクトを対象にする
		if projectValue == "" || projectValue == "all" {
			v3Projects, err := getAllV3Projects(conf)
			if err != nil {
				log.Fatalf("Failed to get v3 projects: %v", err)
			}
			projects = v3Projects
			if !*outputToStdout {
				log.Infof("Found %d v3 projects: %v", len(projects), projects)
			}
		} else {
			for _, p := range strings.Split(projectValue, ",") {
				p = strings.TrimSpace(p)
				if p != "" {
					projects = append(projects, p)
				}
			}
		}

		// コマンドラインフラグが指定されていない場合は環境変数（config）の値を使用
		effectiveUpdateCacheURL := *updateCacheURL
		if effectiveUpdateCacheURL == "" {
			effectiveUpdateCacheURL = conf.DataCatalog_CacheUpdateURL
		}

		if !*outputToStdout {
			if effectiveUpdateCacheURL != "" {
				log.Infof("Update-cache API URL configured: %s", effectiveUpdateCacheURL)
			} else {
				log.Infof("Update-cache API URL not configured")
			}
		}

		var failedProjects []string
		var generator *DatacatalogGenerator
		var anyGenerated bool
		for _, project := range projects {
			generator = NewDatacatalogGenerator(conf, DatacatalogGeneratorOptions{
				OutputToStdout: *outputToStdout,
				OutputURL:      *outputURL,
				UpdateCacheURL: effectiveUpdateCacheURL,
			})
			skipped, err := generator.Generate(project)
			if err != nil {
				log.Errorf("Failed to generate datacatalog for %s: %v", project, err)
				failedProjects = append(failedProjects, project)
				continue
			}
			if !skipped {
				anyGenerated = true
			}
			if !*outputToStdout {
				log.Infof("Successfully generated datacatalog cache for %s", project)
			}
		}

		if len(failedProjects) > 0 {
			log.Warnf("Failed to generate %d project(s): %v", len(failedProjects), failedProjects)
		}

		// 実際に生成されたプロジェクトがある場合のみupdate-cache APIを呼び出す
		if generator != nil && effectiveUpdateCacheURL != "" && anyGenerated {
			ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
			defer cancel()
			if err := generator.NotifyUpdateCache(ctx); err != nil {
				log.Errorf("Failed to call update-cache API: %v", err)
			}
		} else if !*outputToStdout {
			if effectiveUpdateCacheURL == "" {
				log.Infof("Skipping update-cache API call: URL not configured")
			} else if !anyGenerated {
				log.Infof("Skipping update-cache API call: no projects were regenerated (all skipped or failed)")
			}
		}

		os.Exit(0)
	}

	main2(conf)
}

// preprocessArgs は --generate-datacatalog / --export-asset-index が値なしで指定された場合に "all" を補完する
func preprocessArgs() {
	os.Args = completeOptionalFlagValues(os.Args, "generate-datacatalog", "export-asset-index")
}

func completeOptionalFlagValues(args []string, names ...string) []string {
	args = slices.Clone(args)
	for _, name := range names {
		for i, arg := range args {
			// --name または -name を探す
			if arg == "--"+name || arg == "-"+name {
				// 最後の引数、または次の引数が - で始まる場合は値なし
				if i+1 >= len(args) || strings.HasPrefix(args[i+1], "-") {
					// "all" を補完
					args[i] = "--" + name + "=all"
				}
				break
			}
			// --name= 形式（値あり）の場合は何もしない
			if strings.HasPrefix(arg, "--"+name+"=") || strings.HasPrefix(arg, "-"+name+"=") {
				break
			}
		}
	}
	return args
}

// parseProjectsFlag は "all"（または空）を全プロジェクト指定として nil を返し、それ以外はカンマ区切りで分割する
func parseProjectsFlag(v string) []string {
	v = strings.TrimSpace(v)
	if v == "" || v == "all" {
		return nil
	}
	var res []string
	for _, p := range strings.Split(v, ",") {
		if p = strings.TrimSpace(p); p != "" {
			res = append(res, p)
		}
	}
	return res
}

func getAllV3Projects(conf *Config) ([]string, error) {
	pcms, err := plateaucms.New(plateaucms.Config{
		CMSBaseURL:       conf.CMS_BaseURL,
		CMSMainToken:     conf.CMS_Token,
		CMSSystemProject: conf.CMS_TokenProject, // use TokenProject like other services
	})
	if err != nil {
		return nil, fmt.Errorf("failed to create PLATEAU CMS client: %w", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	allMetadata, err := pcms.AllMetadata(ctx, true)
	if err != nil {
		return nil, fmt.Errorf("failed to get metadata: %w", err)
	}

	v3Projects := allMetadata.V3Projects()
	projects := make([]string, 0, len(v3Projects))
	for _, m := range v3Projects {
		projects = append(projects, m.DataCatalogProjectAlias)
	}

	return projects, nil
}

func printHelp() {
	fmt.Println("PLATEAU VIEW Server")
	fmt.Println()
	fmt.Println("Usage:")
	fmt.Println("  plateauview                                      # Start server")
	fmt.Println("  plateauview --generate-datacatalog               # Generate cache for all v3 projects")
	fmt.Println("  plateauview --generate-datacatalog plateau-2024  # Generate cache for specific project")
	fmt.Println("  plateauview --generate-datacatalog plateau-2024,plateau-2023  # Generate cache for multiple projects")
	fmt.Println("  plateauview --generate-datacatalog --output=gs://bucket/path  # Output to GCS")
	fmt.Println("  plateauview --generate-datacatalog plateau-2024 --stdout  # Output to stdout")
	fmt.Println("  plateauview --export-asset-index --source gs://bucket/path --output gs://bucket/path  # Export asset index from the datacatalog cache")
	fmt.Println("  plateauview --export-asset-index plateau-2025 --stdout  # Export asset index of a project from CMS to stdout")
	fmt.Println()
	fmt.Println("Options:")
	fmt.Println("  --generate-datacatalog [projects]  Generate datacatalog cache (no value for all v3 projects, or comma-separated project names)")
	fmt.Println("  --stdout                           Output JSON to stdout instead of file (warnings to stderr)")
	fmt.Println("  --output <url>                     Output cache to specified URL (gs://bucket/path for GCS)")
	fmt.Println("  --update-cache-url <url>           URL to call update-cache API after generation (env: REEARTH_PLATEAUVIEW_DATACATALOG_CACHEUPDATEURL)")
	fmt.Println("  --export-asset-index [projects]    Export NDJSON with one row per CMS asset UUID to <output>/asset-index/assets.ndjson (no value for all v3 projects)")
	fmt.Println("  --source <url>                     Read the datacatalog cache (gs://bucket/path or local dir) instead of CMS (use with --export-asset-index)")
	fmt.Println("  --help                             Show this help message")
}

func main2(conf *Config) {
	log.Infof("reearth-plateauview\n")
	log.Infof("config: %s", conf.Print())

	if conf.GCParcent > 0 {
		debug.SetGCPercent(conf.GCParcent)
	}

	logger := log.NewEcho()
	e := echo.New()
	e.HideBanner = true
	e.HidePort = true
	e.Logger = logger
	e.HTTPErrorHandler = errorHandler(e.DefaultHTTPErrorHandler)
	e.Validator = &customValidator{validator: validator.New()}
	e.Use(
		middleware.RecoverWithConfig(middleware.RecoverConfig{
			LogLevel: glog.ERROR,
		}),
		middleware.RequestID(),
		echo.WrapMiddleware(appx.RequestIDMiddleware()),
		logger.AccessLogger(),
		middleware.CORSWithConfig(middleware.CORSConfig{
			AllowOrigins: conf.Origin,
		}),
	)

	e.GET("/ping", func(c echo.Context) error {
		return c.JSON(http.StatusOK, "pong")
	}, putil.NoCacheMiddleware)

	services := lo.Must(Services(conf))
	serviceNames := lo.Map(services, func(s *Service, _ int) string { return s.Name })
	webhookHandlers := []cmswebhook.Handler{}
	for _, s := range services {
		if s.Echo != nil {
			g := e.Group("")
			if !s.DisableNoCache {
				g.Use(putil.NoCacheMiddleware)
			}
			lo.Must0(s.Echo(g))
		}
		if s.Webhook != nil {
			webhookHandlers = append(webhookHandlers, s.Webhook)
		}
	}

	cmsWebhookHandler(
		e.Group("/webhook"),
		[]byte(conf.CMS_Webhook_Secret),
		webhookHandlers,
	)

	log.Infof("enabled services: %v", serviceNames)
	addr := fmt.Sprintf("[::]:%d", conf.Port)
	log.Infof("http server started on %s", addr)
	// echo's StartH2CServer takes the deprecated type
	log.Fatalf("%v", e.StartH2CServer(addr, &http2.Server{})) //nolint:staticcheck
}

func errorHandler(next func(error, echo.Context)) func(error, echo.Context) {
	return func(err error, c echo.Context) {
		if c.Response().Committed {
			return
		}

		code, msg := errorMessage(err, func(f string, args ...interface{}) {
			c.Echo().Logger.Errorf(f, args...)
		})
		if err := c.JSON(code, map[string]string{
			"error": msg,
		}); err != nil {
			next(err, c)
		}
	}
}

func errorMessage(err error, log func(string, ...interface{})) (int, string) {
	code := http.StatusBadRequest
	msg := err.Error()

	if err2, ok := err.(*echo.HTTPError); ok {
		code = err2.Code
		if msg2, ok := err2.Message.(string); ok {
			msg = msg2
		} else if msg2, ok := err2.Message.(error); ok {
			msg = msg2.Error()
		} else {
			msg = "error"
		}
		if err2.Internal != nil {
			log("echo internal err: %+v", err2)
		}
	} else if errors.Is(err, rerror.ErrNotFound) {
		code = http.StatusNotFound
		msg = "not found"
	} else if errors.Is(err, cms.ErrNotFound) {
		code = http.StatusNotFound
		msg = "not found"
	} else {
		if ierr := rerror.UnwrapErrInternal(err); ierr != nil {
			code = http.StatusInternalServerError
			msg = "internal server error"
		}
	}

	return code, msg
}

type customValidator struct {
	validator *validator.Validate
}

func (cv *customValidator) Validate(i any) error {
	if err := cv.validator.Struct(i); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return nil
}

func funcName(i interface{}) string {
	return strings.TrimPrefix(runtime.FuncForPC(reflect.ValueOf(i).Pointer()).Name(), "main.")
}
