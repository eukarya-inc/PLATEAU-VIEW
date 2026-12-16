# PLATEAU VIEW Server Tools

PLATEAU VIEWサーバーのCMS連携・データ移行ツール集です。

## 概要

このディレクトリには、PLATEAU VIEWのCMSデータ管理に関する以下のツールが含まれています：

- `setup-city-items`: 都市アイテムをCSVから一括登録
- `copy-related`: 関連データセットアイテムをプロジェクト間でコピー
- `upload-assets`: アセットファイルを一括アップロード
- `migrate-v1`: PLATEAU VIEW v1からのデータ移行
- `reconvert-jgd2024`: 公開中の3D TilesとMVTをJGD2024で変換しなおす

## 使い方

サーバーディレクトリから以下のコマンドで実行します：

```bash
cd server
go run . <サブコマンド> [オプション]
```

または、ビルドして実行：

```bash
cd server
go build
./server <サブコマンド> [オプション]
```

### 環境変数の設定

ツール実行時に毎回`-base`や`-token`オプションを指定するのは面倒なので、`.env`ファイルに設定しておくことをおすすめします。

#### .envファイルの作成

`server`ディレクトリに`.env`ファイルを作成し、以下のように設定します：

```bash
# server/.env
REEARTH_PLATEAUVIEW_CMS_BASEURL=https://your-cms-url.com
REEARTH_PLATEAUVIEW_CMS_TOKEN=your-token-here
```

注意: 環境変数名には`REEARTH_PLATEAUVIEW_`プレフィックスが必要です。

#### 簡易設定

プレフィックスを省略した設定も可能です（ただし、正式には`REEARTH_PLATEAUVIEW_`プレフィックス付きが推奨されます）：

```bash
# server/.env（プレフィックスなし）
CMS_BASEURL=https://your-cms-url.com
CMS_TOKEN=your-token-here
CMS_SYSTEMPROJECT=your-system-project-id
```

`.env`ファイルが存在する場合、ツール起動時に自動的に読み込まれます。ログに`config: .env loaded`と表示されれば成功です。

各コマンドで`-base`、`-token`オプションを指定することで、`.env`の設定を上書きできます。

---

## コマンド一覧

### 1. setup-city-items

CSVファイルから都市アイテムをCMSに一括登録します。

システムプロジェクトの`workspaces`アイテムに都市CSVを登録すれば、このコマンドがCloud Run Jobで自動的に実行されます（[workspacesから自動で実行する](#workspacesから自動で実行する)）。

#### 使い方

```bash
go run . setup-city-items \
  -project <PROJECT_ID> \
  -system-project <SYSTEM_PROJECT_ID> \
  -file <CSV_FILE_PATH_OR_URL> \
  [-report-item <WORKSPACES_ITEM_ID>] \
  [-base <CMS_BASE_URL>] \
  [-token <CMS_TOKEN>] \
  [-offset <NUMBER>] \
  [-limit <NUMBER>] \
  [-dryrun]
```

#### オプション

| オプション | 必須 | 説明 | デフォルト |
|---------|------|------|-----------|
| `-project` | ✓ | CMSプロジェクトID | - |
| `-system-project` | ✓ | CMSシステムプロジェクトID | 環境変数`CMS_SYSTEMPROJECT` |
| `-file` | ✓ | CSVファイルのパス、または`http(s)://`のURL | - |
| `-report-item` | | 状態を書き込み、結果をコメントする`workspaces`アイテムのID。`-dryrun`のときは書き込まない | - |
| `-base` | | CMS Base URL | 環境変数`CMS_BASEURL` |
| `-token` | | CMS認証トークン | 環境変数`CMS_TOKEN` |
| `-offset` | | 先頭から読み飛ばすデータ行の数 | 0 |
| `-limit` | | 処理する最大件数 | 0（無制限） |
| `-dryrun` | | 実際には登録せずに動作確認のみ | false |
| `-force` | | 廃止。指定しても何も変わりません | false |

#### 再実行と途中再開

同じCSVで何度実行しても、都市は重複しません。CSVの各行は、プロジェクトにある都市アイテムと`city_code`で突き合わせ、次のどれかになります。

| 判定 | 条件 | 処理 |
|------|------|------|
| `create` | 同じ`city_code`の都市アイテムがない | 都市アイテムと、関連データ・G空間情報センター・各地物のアイテムを作る |
| `resume` | 都市アイテムはあるが、参照が欠けている | 欠けている子アイテムを探し、なければ作って、都市アイテムの参照を埋める |
| `skip` | 都市アイテムがあり、参照が全部そろっている | 何もしない |

処理が途中で止まっても、同じコマンドをもう一度実行すれば続きから埋まります。`city_code`が空の都市アイテム（テスト用など）は突き合わせの対象外です。

実行の最後に、各判定の件数とCSVの補正内容が表示されます。本番の前に`-dryrun`で確認してください。

#### workspacesから自動で実行する

システムプロジェクトの`workspaces`アイテムに`project_id`と都市CSVを入れて保存すると、サーバーがCMSのwebhookを受けて、Cloud Run Jobでこのコマンドを実行します。

`workspaces`モデルには、次のフィールドが必要です。

| キー | 種類 | 内容 |
|------|------|------|
| `city_csv` | アセット | 都市CSV。入れると都市アイテムの作成が始まる |
| `city_setup_status` | タグ（メタデータ。`実行中`・`完了`・`エラー`） | 作成の状態。空のときに作成が始まる。サーバーが書き込む |

開始と終了のたびに、サーバーがアイテムにコメントします。開始のコメントには使ったCSVのファイル名、終了のコメントには各判定の件数、CSVの補正内容、エラーが書かれます。

- 作成は、`city_csv`にCSVがあり、`city_setup_status`が空のときに始まります。`city_setup_status`が`実行中`・`完了`・`エラー`のときは、保存しても何もしません。
- CSVを差し替えたときや、同じCSVでやり直すときは、`city_setup_status`を空にして保存してください。途中で止まった場合も、同じ操作で続きから埋まります。
- `実行中`のあいだは、`city_setup_status`を空にしないでください。もう一つジョブが起動します。
- サーバーは`city_setup_status`を`実行中`にしてから、その値を読み直してジョブを起動します。フィールドのキーが違う、タグに選択肢がないなどで書き込めないときは、ジョブを起動せず、そのアイテムを10分間はやり直しません。
- CSVに誤りがあるときは、何も作らずに`エラー`になり、該当の行がコメントに書かれます。

サーバーには次の設定が必要です。

- 環境変数`REEARTH_PLATEAUVIEW_JOB`に、サーバーがツールのコマンドを実行するJobの名前（`projects/<project>/locations/<region>/jobs/<job>`）。空のときは自動実行しません。Jobは`plateauview-api`と同じイメージで、CMSのURLとトークンを環境変数に持つ必要があります。
- サーバーのサービスアカウントに、そのJobを引数を上書きして実行する権限（`roles/run.jobsExecutorWithOverrides`）。
- システムプロジェクトのあるワークスペースに、サーバーの`/webhook`へのwebhook（`item.create`と`item.update`）。

#### CSVフォーマット

CSVファイルは以下のフォーマットで作成してください：

**ヘッダー行（必須）:**
```csv
city_code,city,city_en,pref,bldg,tran,trk,squr,rwy,wwy,urf,luse,fld,tnm,htd,ifld,rfld,lsld,frn,veg,wtr,dem,brid,tun,cons,ubld,unf,area,gen
```

**データ行:**
```csv
13101,千代田区,chiyoda-ku,東京都,LOD2,LOD3,,,,,LOD1,LOD1,LOD1,LOD1,LOD1,LOD1,LOD1,LOD1,LOD3,LOD2,LOD1,LOD1,LOD2,,,LOD4,,,
```

##### 必須カラム

- `city_code`: 都市コード（5桁）。空の場合は都道府県名と都市名から自動生成されます。指定した場合は、実在するコードか、都道府県名・都市名と一致するかを検査し、合わない行をまとめてエラーにします
- `city`: 都市名（日本語）
- `city_en`: 都市名（英語）
- `pref`: 都道府県名

##### 自動で補正される内容

- 表計算ソフトで消えた先頭の0を補います（`2321` → `02321`）
- ゼロ幅スペースなどの見えない文字と、前後の空白を取り除きます

##### 地物タイプカラム（5列目以降）

各地物タイプに対応するカラムに、LOD値を指定します：

- 値が空でない場合、その地物タイプが有効になります
- 値の例: `LOD1`, `LOD2`, `LOD3`, `LOD4`
- 空の場合、その地物タイプはスキップされます

主な地物タイプ：
- `bldg`: 建築物
- `tran`: 道路
- `trk`: 軌道
- `squr`: 広場
- `rwy`: 鉄道
- `wwy`: 航路
- `urf`: 都市計画決定情報
- `luse`: 土地利用
- `fld`: 洪水浸水想定区域
- `tnm`: 津波浸水想定
- `htd`: 高潮浸水想定区域
- `ifld`: 内水浸水想定区域
- `rfld`: 土砂災害警戒区域
- `lsld`: 土砂災害警戒区域
- `frn`: 都市設備
- `veg`: 植生
- `wtr`: 水部
- `dem`: 地形
- `brid`: 橋梁
- `tun`: トンネル
- `cons`: 建設
- `ubld`: 地下街
- `unf`: 地下施設
- `area`: エリア
- `gen`: 汎用

#### 実行例

```bash
# ドライラン（実際には登録しない）
go run . setup-city-items \
  -project 01234567-89ab-cdef-0123-456789abcdef \
  -system-project fedcba98-7654-3210-fedc-ba9876543210 \
  -file /path/to/cities.csv \
  -dryrun

# 本番実行（.envにCMS_SYSTEMPROJECTを設定している場合）
go run . setup-city-items \
  -project 01234567-89ab-cdef-0123-456789abcdef \
  -file /path/to/cities.csv

# 先頭100行を読み飛ばし、101行目から10件だけ処理
go run . setup-city-items \
  -project 01234567-89ab-cdef-0123-456789abcdef \
  -system-project fedcba98-7654-3210-fedc-ba9876543210 \
  -file /path/to/cities.csv \
  -offset 100 \
  -limit 10
```

#### ⚠️ 重要: ツール実行後の追加作業

`setup-city-items`ツールで都市アイテムを登録した後、**必ずシステムプロジェクトの`workspaces`モデルにプロジェクト情報を登録してください**。この登録を忘れると、FME品質検査・変換処理が実行されません。

##### 必要な作業

1. CMSのシステムプロジェクトにアクセス
2. `workspaces`モデルのアイテムを作成
3. 以下のフィールドを設定：
   - `project_alias`: プロジェクトのエイリアス（例: `plateau-2023`）
   - `project_id`: プロジェクトID（`-project`で指定したID）
   - `cms_api_key`: CMSのAPIキー
   - `converter`: FMEを使用する場合は`fme`または`fme_flow`を設定
   - `sidebar_access_token`: サイドバーアクセストークン（任意の文字列）
   - その他必要な設定

##### トラブルシューティング

もし、CityGMLデータを登録してもFME品質検査・変換処理が実行されない（LOD抽出処理のみ実行される）場合は、以下を確認してください：

- システムプロジェクトの`workspaces`モデルに、対象プロジェクトのアイテムが存在するか
- `converter`フィールドが`fme`または`fme_flow`に設定されているか
- サーバーログに`failed to get metadata: not found`エラーが出ていないか

---

### 2. copy-related

関連データセットアイテムを、あるプロジェクトから別のプロジェクトにコピーします。

#### 使い方

```bash
go run . copy-related \
  -src <SOURCE_PROJECT_ID> \
  -target <TARGET_PROJECT_ID> \
  [-base <CMS_BASE_URL>] \
  [-token <CMS_TOKEN>] \
  [-offset <NUMBER>] \
  [-limit <NUMBER>] \
  [-cache <CACHE_PATH>] \
  [-force] \
  [-dryrun]
```

#### オプション

| オプション | 必須 | 説明 | デフォルト |
|---------|------|------|-----------|
| `-src` | ✓ | コピー元プロジェクトID | - |
| `-target` | ✓ | コピー先プロジェクトID | - |
| `-base` | | CMS Base URL | 環境変数`CMS_BASEURL` |
| `-token` | | CMS認証トークン | 環境変数`CMS_TOKEN` |
| `-offset` | | 処理開始位置 | 0 |
| `-limit` | | 処理する最大件数 | 0（無制限） |
| `-cache` | | キャッシュディレクトリのパス | - |
| `-force` | | 既存データがあっても強制実行 | false |
| `-dryrun` | | 実際にはコピーせずに動作確認のみ | false |

#### 実行例

```bash
# ドライラン
go run . copy-related \
  -src 01234567-89ab-cdef-0123-456789abcdef \
  -target 76543210-fedc-ba98-7654-3210fedcba98 \
  -dryrun

# 本番実行（キャッシュ使用）
go run . copy-related \
  -src 01234567-89ab-cdef-0123-456789abcdef \
  -target 76543210-fedc-ba98-7654-3210fedcba98 \
  -cache ./cache
```

---

### 3. upload-assets

指定ディレクトリ内のZIPファイルをCMSに一括アップロードします。

#### 使い方

```bash
go run . upload-assets \
  -project <PROJECT_ID> \
  -target <DIRECTORY_PATH> \
  [-base <CMS_BASE_URL>] \
  [-token <CMS_TOKEN>]
```

#### オプション

| オプション | 必須 | 説明 | デフォルト |
|---------|------|------|-----------|
| `-project` | ✓ | CMSプロジェクトID | - |
| `-target` | ✓ | アップロード対象ディレクトリ | - |
| `-base` | | CMS Base URL | 環境変数`CMS_BASEURL` |
| `-token` | | CMS認証トークン | 環境変数`CMS_TOKEN` |

#### 実行例

```bash
go run . upload-assets \
  -project 01234567-89ab-cdef-0123-456789abcdef \
  -target /path/to/assets/
```

**注意:** `.zip`拡張子のファイルのみがアップロードされます。

---

### 4. migrate-v1

PLATEAU VIEW v1からv3へのデータ移行用ツールです。指定されたリストファイルに基づいてファイルをダウンロードし、ZIPアーカイブを作成します。

#### 使い方

```bash
go run . migrate-v1 \
  -list <LIST_FILE_PATH> \
  -base <BASE_URL> \
  -output <OUTPUT_DIRECTORY> \
  [-prefix <PREFIX>] \
  [-offset <NUMBER>] \
  [-wetrun]
```

#### オプション

| オプション | 必須 | 説明 | デフォルト |
|---------|------|------|-----------|
| `-list` | ✓ | ファイルリストのパス | - |
| `-base` | ✓ | ダウンロード元のベースURL | - |
| `-output` | ✓ | 出力先ディレクトリ | - |
| `-prefix` | | フィルタリング用のプレフィックス | - |
| `-offset` | | 処理開始位置 | 0 |
| `-wetrun` | | 実際にダウンロードを実行（指定しない場合はドライラン） | false |

#### 実行例

```bash
# ドライラン
go run . migrate-v1 \
  -list /path/to/list.txt \
  -base https://old-server.example.com \
  -output ./output

# 本番実行
go run . migrate-v1 \
  -list /path/to/list.txt \
  -base https://old-server.example.com \
  -output ./output \
  -wetrun
```

### 5. reconvert-jgd2024

公開中の地物アイテムを、Flowでもう一度変換します。Flowのトリガーが出力するJGD2024の3D TilesとMVTが、既存のJGD2011の3D TilesとMVTと並んでアイテムの`data`に追加されます。JGD2011の3D TilesとMVTは残ります。

#### 対象

PLATEAUのプロジェクト（workspacesモデルの`datacatalog_project_alias`が`plateau-<年度>`で、スキーマがv3のもの）から、次の条件を満たすアイテムを選びます。

- 都市・地物型ごとに、公開中のアイテムのうち、最新年度のもの。データカタログが配信するのはこのアイテムです
  - 公開中とは、都市の`city_public`がオン、または`<地物型>_public`がオンで地物アイテムの`status`が`確認可能`のもの
- `plateau-features`で変換ありの地物型
- CityGMLがある
- 仕様書が第4版以降
  - 都市やアイテムの変換ツール（`converter`）の指定によらず、Flowで変換します
  - そのアイテムの版に、`plateau-spec`でFlowの変換トリガーが設定されていないときは、トリガーが設定されている一番新しい版のものを使います（第4版は第5版と同じワークフローで変換できるため）
- `data`にアセットがある
- `data`に、JGD2024版（ファイル名に`_jgd2024`）がまだないアセットがある
  - MVTも3D Tilesと同じくJGD2024版を作ります。MVTだけのアイテムも、3D TilesだけがJGD2024版になっているアイテムも変換します
  - `_full`の有無は区別しません。例えば`…_3dtiles_lod1_full_jgd2024.zip`があれば、`…_3dtiles_lod1.zip`のJGD2024版もあるとみなします

ユースケースと関連データセットは対象外です。

JGD2024の3D TilesとMVT（ファイル名に`_jgd2024`）は、どのアイテムでもFlowの出力です。変換ツールの設定（`converter`）は書き換えないので、FMEを指定したアイテムでは、JGD2011の3D TilesとMVTはFMEの出力のまま残ります。

#### 使い方

```bash
# 対象の一覧と、対象外にした理由を表示する
go run . reconvert-jgd2024 -dryrun

# 1件だけ変換する
go run . reconvert-jgd2024 -limit 1 -concurrency 1
```

| オプション | 説明 | デフォルト |
|---------|------|-----------|
| `-projects` | `<年度>=<プロジェクトID>`のカンマ区切り。空のときはworkspacesから探す | - |
| `-years` | workspacesから探すプロジェクトの年度（カンマ区切り） | すべて |
| `-cities` | 都市コード（カンマ区切り） | すべて |
| `-features` | 地物型（カンマ区切り） | すべて |
| `-limit` | 起動する変換の最大数 | 0（無制限） |
| `-concurrency` | 同時に実行する変換の数 | 2 |
| `-max-failures` | この数だけ失敗したら、新しい変換を起動しない | 3 |
| `-server` | PLATEAU VIEWサーバーのURL。IDトークンのaudienceにもなる | `https://api.plateauview.mlit.go.jp` |
| `-impersonate-service-account` | 自分の認証情報で、このサービスアカウントのIDトークンを作る | - |
| `-id-token` | 代わりに使うIDトークン（1時間で失効） | 環境変数`RECONVERT_ID_TOKEN` |
| `-state` | 結果を記録するJSON Linesファイル | `reconvert-jgd2024.jsonl` |
| `-poll` | 実行中の変換を確認する間隔 | 30s |
| `-timeout` | 1件の変換を待つ時間 | 6h |
| `-dryrun` | 変換せずに対象を表示する | false |

変換は、サーバーの`POST /reconvert`に`crs: JGD2024`を指定して1件ずつ起動し、`conv_status`が`成功`か`エラー`になるまで待ちます。成功したら、`data`にJGD2024のアセットができたかを確かめます。JGD2024版ができなかったアセットがあるときは、状態ファイルのメッセージにそのファイル名を残します。

変換の起動は、`-concurrency`の値によらず1件ずつ順に行います。Flowは、同じトリガーへの起動が同時に届くと、1件を残して500（`NoSuchTransaction`）で断るためです。断られた起動は、10秒、20秒、40秒と待って3回までやり直します。同じ地物型を複数のプロセスで同時に変換すると、プロセスの間でこの衝突が起きるので、地物型ごとに1つのプロセスで実行してください。

途中で止めても、変換はFlowとサーバーで最後まで進みます。もう一度実行すると、どのアセットにもJGD2024版があるアイテムと、状態ファイルに`done`と記録されたアイテムは飛ばされるので、続きから変換されます。JGD2024版ができなかったアセットがあっても`done`のアイテムは変換しなおさないので、MVTのJGD2024版ができる前に3D Tilesだけを変換したアイテムを変換しなおすときは、別の状態ファイルを指定してください。

変換結果がJGD2024でなかったとき（FlowのワークフローがまだJGD2024を出力しないときなど）は、アイテムに反映せず、`conv_status`を`エラー`にします。既存のJGD2011の3D TilesとMVTは置き換えられません。`_jgd2024`のついていないMVTはJGD2011のアセットとみなすので、JGD2024の変換結果のMVTにこれがついていないときも、同じくエラーになります。

変換を起動できなかったときは、`conv_status`を元の値に戻し、理由をアイテムのコメントに残します。Flowが結果を返さなかった変換は`実行中`のまま残り、次の実行でも飛ばされます。そのようなアイテムは、`conv_status`を手で戻してください。

#### 認証

`/reconvert`は、許可したサービスアカウントのGoogle IDトークンで認証します。

- サーバーの環境変数`REEARTH_PLATEAUVIEW_ADMIN_SERVICEACCOUNTS`に、許可するサービスアカウントのメールアドレスをカンマ区切りで設定します。空のときは、すべてのリクエストを拒否します。
- IDトークンのaudienceは、サーバーの`REEARTH_PLATEAUVIEW_HOST`です。
- 許可するのは、このツール専用の、IAMロールを何も持たないサービスアカウントにしてください。トークンが漏れても、できるのは変換の起動だけになります。
- 手元で実行するときは`-impersonate-service-account`を指定します。そのサービスアカウントに対する`roles/iam.serviceAccountOpenIdTokenCreator`（IDトークンだけを作れるロール）が必要です。`roles/iam.serviceAccountTokenCreator`はアクセストークンも作れるので、使わないでください。
- Cloud Run Jobで実行するときは、Jobのサービスアカウントのトークンが使われます。そのサービスアカウントも許可リストに入れてください。

```bash
gcloud auth application-default login
go run . reconvert-jgd2024 -impersonate-service-account <SA_EMAIL> -limit 1
```

`-id-token`には、ほかの方法で作ったIDトークンを渡せます。audienceはサーバーのURLにして、メールアドレス（`email`と`email_verified`）を含めてください。含まれていないと拒否されます。なお、`gcloud auth print-identity-token --impersonate-service-account`はアクセストークンも取得するので、`roles/iam.serviceAccountOpenIdTokenCreator`だけでは使えません。

---

## トラブルシューティング

### エラー: "CMS base URL is required"

環境変数`CMS_BASEURL`が設定されていないか、`-base`オプションが指定されていません。

**解決方法:**
```bash
# .envファイルに設定（推奨）
cat >> server/.env << EOF
REEARTH_PLATEAUVIEW_CMS_BASEURL=https://your-cms-url.com
REEARTH_PLATEAUVIEW_CMS_TOKEN=your-token-here
REEARTH_PLATEAUVIEW_CMS_SYSTEMPROJECT=your-system-project-id
EOF

# または、コマンドで直接指定
go run . setup-city-items \
  -base https://your-cms-url.com \
  -token your-token-here \
  -system-project your-system-project-id \
  ...
```

### エラー: "CMS system project ID is required"

システムプロジェクトIDが設定されていません。

**解決方法:**
`.env`ファイルに`REEARTH_PLATEAUVIEW_CMS_SYSTEMPROJECT`を追加するか、`-system-project`オプションで指定してください：
```bash
# .envファイルに追加
echo "REEARTH_PLATEAUVIEW_CMS_SYSTEMPROJECT=your-system-project-id" >> server/.env

# または、コマンドで指定
go run . setup-city-items -system-project your-system-project-id ...
```

### エラー: "invalid city codes"

`city_code`が存在しないか、都道府県名・都市名と一致しない行があります。エラーには該当する行番号がすべて表示されます。

**解決方法:**
CSVの該当行の`city_code`・`pref`・`city`を確認してください。

### エラー: "invalid header"

CSVファイルのヘッダーが正しくありません。

**解決方法:**
CSVファイルのヘッダー行に以下の必須カラムがあることを確認してください：
- `pref`
- `city`
- `city_en`

### CSVファイルのエンコーディングエラー

CSVファイルがUTF-8でエンコードされていることを確認してください。

**解決方法（macOS/Linux）:**
```bash
# ファイルのエンコーディングを確認
file -I your-file.csv

# Shift-JISからUTF-8に変換
iconv -f SHIFT-JIS -t UTF-8 input.csv > output.csv
```

---

## 開発者向け情報

### コードの場所

- メインエントリーポイント: `tool.go`
- 各ツールの実装:
  - `setup-city-items.go` → `../cmsintegration/cmsintsetup/setup_cities.go`
  - `copy-related-items.go` → `../cmsintegration/cmsintsetup/copy_related.go`
  - `reconvert-jgd2024.go` → `../cmsintegration/cmsintsetup/reconvert_jgd2024.go`（サーバー側は`../cmsintegration/cmsintflow/reconvert.go`）
  - `upload-assets.go`
  - `migrate-v1.go`

### テスト

```bash
cd server
go test ./cmsintegration/cmsintsetup/...
```

### 新しいツールの追加方法

1. `tool/`ディレクトリに新しいファイルを作成（例: `new-tool.go`）
2. 関数を実装：
   ```go
   func newTool(conf *Config, args []string) error {
       // 実装
       return nil
   }
   ```
3. `tool.go`の`Main`関数に新しいケースを追加：
   ```go
   case "new-tool":
       err = newTool(conf, args)
   ```

---

## ライセンス

APACHE-2.0
