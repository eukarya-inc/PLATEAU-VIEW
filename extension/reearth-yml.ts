import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

import { stringify } from "yaml";

const pkg = createRequire(import.meta.url)("./package.json") as { version: string };

const yml = {
  id: "plateau-view-3",
  name: "PLATEAUVIEW3.0",
  version: pkg.version,
  extensions: [
    {
      id: "toolbar-widget",
      type: "widget",
      name: "Toolbar",
      widgetLayout: {
        extendable: {
          horizontally: true,
        },
        defaultLocation: {
          zone: "outer",
          section: "center",
          area: "top",
        },
        extended: true,
      },
      schema: {
        groups: [
          {
            id: "default",
            title: "PLATEAUデータセット",
            fields: [
              {
                id: "plateauURL",
                type: "string",
                title: "バックエンドURL",
              },
              {
                id: "projectName",
                type: "string",
                title: "プロジェクト名",
              },
              {
                id: "plateauAccessToken",
                type: "string",
                title: "バックエンドアクセストークン",
                private: true,
              },
              {
                id: "catalogURL",
                type: "string",
                title: "データカタログURL",
              },
              {
                id: "catalogURLForAdmin",
                type: "string",
                title: "Admin用データカタログURL",
              },
              {
                id: "datasetAttributesURL",
                type: "string",
                title: "データセット属性用URL",
              },
              {
                id: "cityGMLURL",
                type: "string",
                title: "CityGMLサーバーバックエンドURL",
              },
              {
                id: "geoURL",
                type: "string",
                title: "GeoサーバーバックエンドURL",
              },
              {
                id: "gsiTileURL",
                type: "string",
                title: "地理院地図タイルURL",
              },
              {
                id: "googleStreetViewAPIKey",
                type: "string",
                title: "Google Street View API Key",
              },
              {
                id: "geojsonURL",
                type: "string",
                title: "GeoJson URL",
              },
              {
                id: "reearthURL",
                type: "string",
                title: "Re:Earthプロジェクトの公開URL",
              },
              {
                id: "arURL",
                type: "string",
                title: "AR App URL",
              },
              {
                id: "enableGeoPub",
                type: "bool",
                title: "G空間情報センターに公開",
              },
              {
                id: "hideFeedback",
                type: "bool",
                title: "フィードバックを非表示",
              },
            ],
          },
          {
            id: "optional",
            title: "任意設定",
            fields: [
              {
                id: "projectNameForCity",
                type: "string",
                title: "自治体用プロジェクト名",
              },
              {
                id: "plateauAccessTokenForCity",
                type: "string",
                title: "自治体用バックエンドアクセストークン",
                private: true,
              },
              {
                id: "cityName",
                type: "string",
                title: "都市名",
              },
              {
                id: "cityCode",
                type: "string",
                title: "行政コード",
              },
              {
                id: "primaryColor",
                type: "string",
                ui: "color",
                title: "プライマリカラー",
              },
              {
                id: "mainLogo",
                type: "url",
                ui: "image",
                title: "メインロゴ",
              },
              {
                id: "menuLogo",
                type: "url",
                ui: "image",
                title: "メニューロゴ",
              },
              {
                id: "siteUrl",
                type: "string",
                title: "サイトURL",
              },
              {
                id: "pedestrian",
                type: "camera",
                title: "歩行者視点",
              },
              {
                id: "terrainUrl",
                type: "string",
                title: "地形 layer.json URL",
                description:
                  "Cesium ion の代わりに任意の quantized-mesh 地形 (layer.json) を読み込みます。CORS 許可が必要です。",
              },
              {
                id: "plateauCrs",
                type: "string",
                title: "PLATEAU 3D Tiles・MVT の高さの測地系",
                description:
                  "表示する 3D Tiles と MVT の版を選びます。選んだ測地系の版がないデータは表示されません（別の測地系の版で代用しません）。未設定のときは、データカタログの既定の測地系（現在は JGD2011）になります。",
                choices: [
                  { key: "JGD2011", label: "JGD2011（測地成果2011）" },
                  { key: "JGD2024", label: "JGD2024（測地成果2024）" },
                ],
              },
            ],
          },
        ],
      },
    },
    {
      id: "search-widget",
      type: "widget",
      name: "Search",
      widgetLayout: {
        extendable: {
          vertically: true,
        },
        defaultLocation: {
          zone: "inner",
          section: "left",
          area: "middle",
        },
        extended: true,
      },
    },
    {
      id: "inspector-widget",
      type: "widget",
      name: "Inspector",
      widgetLayout: {
        extendable: {
          vertically: true,
        },
        defaultLocation: {
          zone: "inner",
          section: "right",
          area: "middle",
        },
        extended: true,
      },
    },
    {
      id: "editor-widget",
      type: "widget",
      name: "Editor",
      widgetLayout: {
        defaultLocation: {
          zone: "outer",
          section: "right",
          area: "top",
        },
      },
    },
    {
      id: "sample-editor-widget",
      type: "widget",
      name: "SampleEditor",
      widgetLayout: {
        defaultLocation: {
          zone: "inner",
          section: "right",
          area: "bottom",
        },
      },
    },
    {
      id: "notification-widget",
      type: "widget",
      name: "Notification",
      widgetLayout: {
        extendable: {
          horizontally: true,
        },
        defaultLocation: {
          zone: "inner",
          section: "right",
          area: "bottom",
        },
        extended: true,
      },
      schema: {
        groups: [
          {
            id: "default",
            title: "お知らせ",
            fields: [
              {
                id: "isEnable",
                type: "bool",
                title: "有効",
              },
              {
                id: "content",
                type: "string",
                title: "お知らせ内容",
                ui: "multiline",
                description:
                  "This field support MD format, please type in your notification content here",
              },
              {
                id: "startTime",
                type: "string",
                title: "開始時刻",
                ui: "datetime",
                description: "Notification Widget will display after this time if the Enable is ON",
              },
              {
                id: "finishTime",
                type: "string",
                title: "終了時刻",
                ui: "datetime",
                description:
                  "Notification Widget will display before this time if the Enable is ON",
              },
            ],
          },
        ],
      },
    },
    {
      id: "data-attribution-widget",
      type: "widget",
      name: "Data Attribution",
      widgetLayout: {
        extendable: {
          horizontally: true,
        },
        defaultLocation: {
          zone: "inner",
          section: "left",
          area: "bottom",
        },
        extended: true,
      },
    },
  ],
};

writeFileSync(resolve("./reearth.yml"), stringify(yml));
