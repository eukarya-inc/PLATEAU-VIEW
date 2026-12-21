/* eslint-disable */
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
export enum AreaType {
  /** 市町村 */
  City = 'CITY',
  /** 全球（グローバル） */
  Global = 'GLOBAL',
  /** 都道府県 */
  Prefecture = 'PREFECTURE',
  /** 区（政令指定都市のみ） */
  Ward = 'WARD'
}

/** 地域を検索するためのクエリ。 */
export type AreasInput = {
  /**
   * 地域の種類。例えば、市を検索したい場合は CITY を指定します。複数指定するとOR条件で検索を行います。
   * 未指定の場合、全ての地域を対象に検索します。
   */
  areaTypes?: Array<AreaType> | null | undefined;
  /**
   * データセットの種類のカテゴリ。例えば、PLATEAU都市モデルデータセットが存在する地域を検索したい場合は PLATEAU を指定します。複数指定するとOR条件で検索を行います。
   * 未指定の場合、全てのカテゴリのデータセットを対象に検索します。
   */
  categories?: Array<DatasetTypeCategory> | null | undefined;
  /**
   * データセットの種類コード。例えば、建築物モデルのデータセットが存在する地域を検索したい場合は "bldg" を指定します。複数指定するとOR条件で検索を行います。
   * 未指定の場合、全てのデータセットの種類を対象に検索します。
   */
  datasetTypes?: Array<string> | null | undefined;
  /** parentCode が指定された場合に、その地域に間接的に属している地域も検索対象にするかどうか。デフォルトは false です。 */
  deep?: boolean | null | undefined;
  /** 属しているDatasetが存在しない都市を含めます。通常のデータセットは存在しないが、 CityGMLDataset の city として使用されている都市が含まれます。 */
  includeEmpty?: boolean | null | undefined;
  /** datasetTypes が指定された場合に、検索結果にその地域の親も含めるかどうか。デフォルトは false です。 */
  includeParents?: boolean | null | undefined;
  /** 検索したい地域が属する親となる地域のコード。例えば東京都に属する都市を検索したい場合は "13" を指定します。 */
  parentCode?: any;
  /** 検索文字列。複数指定するとAND条件で絞り込み検索が行えます。 */
  searchTokens?: Array<string> | null | undefined;
};

/** 高さの測地系。 */
export enum Crs {
  /** 測地成果2011（JGD2011） */
  Jgd2011 = 'JGD2011',
  /** 測地成果2024（JGD2024） */
  Jgd2024 = 'JGD2024'
}

/** データセットのフォーマット。 */
export enum DatasetFormat {
  /** 3D Tiles */
  Cesium3Dtiles = 'CESIUM3DTILES',
  /** CSV */
  Csv = 'CSV',
  /** CZML */
  Czml = 'CZML',
  /** GeoJSON */
  Geojson = 'GEOJSON',
  /** GlTF */
  Gltf = 'GLTF',
  /** GTFS Realtime */
  GtfsRealtime = 'GTFS_REALTIME',
  /** Mapbox Vector Tile */
  Mvt = 'MVT',
  /** XYZで分割された画像タイル。/{z}/{x}/{y}.png のようなURLになります。 */
  Tiles = 'TILES',
  /** Tile Map Service */
  Tms = 'TMS',
  /** Web Map Service */
  Wms = 'WMS'
}

/** データセットの種類のカテゴリ。 */
export enum DatasetTypeCategory {
  /** その他のデータセット */
  Generic = 'GENERIC',
  /** PLATEAU都市モデルデータセット */
  Plateau = 'PLATEAU',
  /** 関連データセット */
  Related = 'RELATED'
}

/** データセットの種類を検索するためのクエリ。 */
export type DatasetTypesInput = {
  /** データセットの種類のカテゴリ。 */
  category?: DatasetTypeCategory | null | undefined;
  /** データセットの種類が属するPLATEAU都市モデルの仕様名。 */
  plateauSpec?: string | null | undefined;
  /** データセットの種類が属するPLATEAU都市モデルの仕様の公開年度（西暦）。 */
  year?: number | null | undefined;
};

/** データセットを検索するためのクエリ。 */
export type DatasetsInput = {
  /**
   * PLATEAU ARで閲覧可能なデータセットを含めるかどうか。
   * trueの場合はARで閲覧可能なデータセットのみ、falseの場合はARで閲覧不可能なデータセットのみを返します。
   */
  ar?: boolean | null | undefined;
  /** データセットの地域コード（都道府県コードや市区町村コードが使用可能）。複数指定するとOR条件で検索を行います。 */
  areaCodes?: Array<any> | null | undefined;
  /** 検索結果から除外するデータセットの種類コード。種類コードは例えば "bldg"（建築物モデル）の他、"plateau"（PLATEAU都市モデルデータセット）、"related"（関連データセット）、"generic"（その他のデータセット）が使用可能です。 */
  excludeTypes?: Array<string> | null | undefined;
  /** 特殊なグループを持つデータセットのみを検索対象にするかどうか。デフォルトはfalseです。 */
  groupedOnly?: boolean | null | undefined;
  /** 検索結果に含めるデータセットの種類コード。未指定の場合、全てのデータセットの種類を対象に検索し、指定するとその種類で検索結果を絞り込みます。種類コードは例えば "bldg"（建築物モデル）の他、"plateau"（PLATEAU都市モデルデータセット）、"related"（関連データセット）、"generic"（その他のデータセット）が使用可能です。 */
  includeTypes?: Array<string> | null | undefined;
  /** 仕様書のバージョン。「第2.3版」「2.3」「2」などの文字列が使用可能です。 */
  plateauSpec?: string | null | undefined;
  /** データの公開年度（西暦）。 */
  registrationYear?: number | null | undefined;
  /** 検索文字列。複数指定するとAND条件で絞り込み検索が行えます。 */
  searchTokens?: Array<string> | null | undefined;
  /**
   * areaCodesで指定された地域に直接属しているデータセットのみを検索対象にするかどうか。
   * デフォルトはfalseで、指定された地域に間接的に属するデータセットも全て検索します。
   * 例えば、札幌市を対象にした場合、札幌市には中央区や北区といった区のデータセットも存在しますが、trueにすると札幌市のデータセットのみを返します。
   */
  shallow?: boolean | null | undefined;
  /** データの整備年度（西暦）。 */
  year?: number | null | undefined;
};

type DatasetItemFragment_GenericDatasetItem_Fragment = { __typename: 'GenericDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null };

type DatasetItemFragment_PlateauDatasetItem_Fragment = { __typename: 'PlateauDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null };

type DatasetItemFragment_RelatedDatasetItem_Fragment = { __typename: 'RelatedDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null };

export type DatasetItemFragmentFragment =
  | DatasetItemFragment_GenericDatasetItem_Fragment
  | DatasetItemFragment_PlateauDatasetItem_Fragment
  | DatasetItemFragment_RelatedDatasetItem_Fragment
;

type DatasetFragment_GenericDataset_Fragment = { __typename: 'GenericDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'GenericDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'GenericDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } };

type DatasetFragment_PlateauDataset_Fragment = { __typename: 'PlateauDataset', subname: string | null, id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'PlateauDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, plateauSpecMinor: { __typename: 'PlateauSpecMinor', majorVersion: number }, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'PlateauDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } };

type DatasetFragment_RelatedDataset_Fragment = { __typename: 'RelatedDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'RelatedDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'RelatedDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } };

export type DatasetFragmentFragment =
  | DatasetFragment_GenericDataset_Fragment
  | DatasetFragment_PlateauDataset_Fragment
  | DatasetFragment_RelatedDataset_Fragment
;

export type AreasQueryVariables = Exact<{
  input: AreasInput;
}>;


export type AreasQuery = { __typename: 'Query', areas: Array<
    | { __typename: 'City', id: string, code: any, name: string }
    | { __typename: 'GlobalArea', id: string, code: any, name: string }
    | { __typename: 'Prefecture', id: string, code: any, name: string }
    | { __typename: 'Ward', id: string, code: any, name: string }
  > };

export type AreaDatasetsQueryVariables = Exact<{
  code: any;
  input: DatasetsInput;
  crs?: Crs | null | undefined;
}>;


export type AreaDatasetsQuery = { __typename: 'Query', area:
    | { __typename: 'City', id: string, code: any, name: string, datasets: Array<
        | { __typename: 'GenericDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'GenericDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'GenericDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
        | { __typename: 'PlateauDataset', subname: string | null, id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'PlateauDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, plateauSpecMinor: { __typename: 'PlateauSpecMinor', majorVersion: number }, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'PlateauDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
        | { __typename: 'RelatedDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'RelatedDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'RelatedDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
      > }
    | { __typename: 'GlobalArea', id: string, code: any, name: string, datasets: Array<
        | { __typename: 'GenericDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'GenericDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'GenericDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
        | { __typename: 'PlateauDataset', subname: string | null, id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'PlateauDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, plateauSpecMinor: { __typename: 'PlateauSpecMinor', majorVersion: number }, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'PlateauDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
        | { __typename: 'RelatedDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'RelatedDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'RelatedDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
      > }
    | { __typename: 'Prefecture', id: string, code: any, name: string, datasets: Array<
        | { __typename: 'GenericDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'GenericDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'GenericDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
        | { __typename: 'PlateauDataset', subname: string | null, id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'PlateauDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, plateauSpecMinor: { __typename: 'PlateauSpecMinor', majorVersion: number }, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'PlateauDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
        | { __typename: 'RelatedDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'RelatedDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'RelatedDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
      > }
    | { __typename: 'Ward', id: string, code: any, name: string, datasets: Array<
        | { __typename: 'GenericDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'GenericDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'GenericDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
        | { __typename: 'PlateauDataset', subname: string | null, id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'PlateauDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, plateauSpecMinor: { __typename: 'PlateauSpecMinor', majorVersion: number }, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'PlateauDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
        | { __typename: 'RelatedDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'RelatedDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'RelatedDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
      > }
   | null };

export type DatasetsQueryVariables = Exact<{
  input: DatasetsInput;
  crs?: Crs | null | undefined;
}>;


export type DatasetsQuery = { __typename: 'Query', datasets: Array<
    | { __typename: 'GenericDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'GenericDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'GenericDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
    | { __typename: 'PlateauDataset', subname: string | null, id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'PlateauDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, plateauSpecMinor: { __typename: 'PlateauSpecMinor', majorVersion: number }, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'PlateauDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
    | { __typename: 'RelatedDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'RelatedDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'RelatedDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
  > };

export type DatasetByIdQueryVariables = Exact<{
  id: string | number;
  crs?: Crs | null | undefined;
}>;


export type DatasetByIdQuery = { __typename: 'Query', node:
    | { __typename: 'City' }
    | { __typename: 'CityGMLDataset' }
    | { __typename: 'GenericDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'GenericDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'GenericDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
    | { __typename: 'GenericDatasetItem' }
    | { __typename: 'GenericDatasetType' }
    | { __typename: 'GlobalArea' }
    | { __typename: 'PlateauDataset', subname: string | null, id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'PlateauDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, plateauSpecMinor: { __typename: 'PlateauSpecMinor', majorVersion: number }, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'PlateauDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
    | { __typename: 'PlateauDatasetItem' }
    | { __typename: 'PlateauDatasetType' }
    | { __typename: 'PlateauSpec' }
    | { __typename: 'PlateauSpecMinor' }
    | { __typename: 'Prefecture' }
    | { __typename: 'RelatedDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'RelatedDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'RelatedDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
    | { __typename: 'RelatedDatasetItem' }
    | { __typename: 'RelatedDatasetType' }
    | { __typename: 'Ward' }
   | null };

export type DatasetsByIdsQueryVariables = Exact<{
  ids: Array<string | number> | string | number;
  crs?: Crs | null | undefined;
}>;


export type DatasetsByIdsQuery = { __typename: 'Query', nodes: Array<
    | { __typename: 'City' }
    | { __typename: 'CityGMLDataset' }
    | { __typename: 'GenericDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'GenericDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'GenericDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
    | { __typename: 'GenericDatasetItem' }
    | { __typename: 'GenericDatasetType' }
    | { __typename: 'GlobalArea' }
    | { __typename: 'PlateauDataset', subname: string | null, id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'PlateauDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, plateauSpecMinor: { __typename: 'PlateauSpecMinor', majorVersion: number }, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'PlateauDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
    | { __typename: 'PlateauDatasetItem' }
    | { __typename: 'PlateauDatasetType' }
    | { __typename: 'PlateauSpec' }
    | { __typename: 'PlateauSpecMinor' }
    | { __typename: 'Prefecture' }
    | { __typename: 'RelatedDataset', id: string, name: string, description: string | null, year: number, groups: Array<string> | null, openDataUrl: string | null, prefectureId: string | null, prefectureCode: any, cityId: string | null, cityCode: any, wardId: string | null, wardCode: any, admin: any, items: Array<{ __typename: 'RelatedDatasetItem', id: string, format: DatasetFormat, name: string, url: string, layers: Array<string> | null }>, prefecture: { __typename: 'Prefecture', name: string, code: any } | null, city: { __typename: 'City', name: string, code: any } | null, ward: { __typename: 'Ward', name: string, code: any } | null, type: { __typename: 'RelatedDatasetType', id: string, code: string, name: string, category: DatasetTypeCategory, order: number } }
    | { __typename: 'RelatedDatasetItem' }
    | { __typename: 'RelatedDatasetType' }
    | { __typename: 'Ward' }
   | null> };

export type DatasetTypesQueryVariables = Exact<{
  input?: DatasetTypesInput | null | undefined;
}>;


export type DatasetTypesQuery = { __typename: 'Query', datasetTypes: Array<
    | { __typename: 'GenericDatasetType', id: string, name: string, code: string, order: number }
    | { __typename: 'PlateauDatasetType', id: string, name: string, code: string, order: number }
    | { __typename: 'RelatedDatasetType', id: string, name: string, code: string, order: number }
  > };

export type PlateauSpecsQueryVariables = Exact<{ [key: string]: never; }>;


export type PlateauSpecsQuery = { __typename: 'Query', plateauSpecs: Array<{ __typename: 'PlateauSpec', majorVersion: number }> };

export const DatasetItemFragmentFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetItemFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"DatasetItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"format"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"layers"}}]}}]} as unknown as DocumentNode<DatasetItemFragmentFragment, unknown>;
export const DatasetFragmentFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Dataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"year"}},{"kind":"Field","name":{"kind":"Name","value":"groups"}},{"kind":"Field","name":{"kind":"Name","value":"openDataUrl"}},{"kind":"Field","name":{"kind":"Name","value":"prefectureId"}},{"kind":"Field","name":{"kind":"Name","value":"prefectureCode"}},{"kind":"Field","name":{"kind":"Name","value":"cityId"}},{"kind":"Field","name":{"kind":"Name","value":"cityCode"}},{"kind":"Field","name":{"kind":"Name","value":"wardId"}},{"kind":"Field","name":{"kind":"Name","value":"wardCode"}},{"kind":"Field","name":{"kind":"Name","value":"prefecture"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"city"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"ward"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"type"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"category"}},{"kind":"Field","name":{"kind":"Name","value":"order"}}]}},{"kind":"Field","name":{"kind":"Name","value":"admin"}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"PlateauDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"crs"},"value":{"kind":"Variable","name":{"kind":"Name","value":"crs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}},{"kind":"Field","name":{"kind":"Name","value":"subname"}},{"kind":"Field","name":{"kind":"Name","value":"plateauSpecMinor"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"majorVersion"}}]}}]}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"RelatedDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}}]}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"GenericDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetItemFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"DatasetItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"format"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"layers"}}]}}]} as unknown as DocumentNode<DatasetFragmentFragment, unknown>;
export const AreasDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Areas"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AreasInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"areas"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]} as unknown as DocumentNode<AreasQuery, AreasQueryVariables>;
export const AreaDatasetsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"AreaDatasets"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"code"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AreaCode"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DatasetsInput"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"crs"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Crs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"area"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"code"},"value":{"kind":"Variable","name":{"kind":"Name","value":"code"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"datasets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetFragment"}}]}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetItemFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"DatasetItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"format"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"layers"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Dataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"year"}},{"kind":"Field","name":{"kind":"Name","value":"groups"}},{"kind":"Field","name":{"kind":"Name","value":"openDataUrl"}},{"kind":"Field","name":{"kind":"Name","value":"prefectureId"}},{"kind":"Field","name":{"kind":"Name","value":"prefectureCode"}},{"kind":"Field","name":{"kind":"Name","value":"cityId"}},{"kind":"Field","name":{"kind":"Name","value":"cityCode"}},{"kind":"Field","name":{"kind":"Name","value":"wardId"}},{"kind":"Field","name":{"kind":"Name","value":"wardCode"}},{"kind":"Field","name":{"kind":"Name","value":"prefecture"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"city"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"ward"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"type"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"category"}},{"kind":"Field","name":{"kind":"Name","value":"order"}}]}},{"kind":"Field","name":{"kind":"Name","value":"admin"}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"PlateauDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"crs"},"value":{"kind":"Variable","name":{"kind":"Name","value":"crs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}},{"kind":"Field","name":{"kind":"Name","value":"subname"}},{"kind":"Field","name":{"kind":"Name","value":"plateauSpecMinor"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"majorVersion"}}]}}]}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"RelatedDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}}]}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"GenericDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}}]}}]}}]} as unknown as DocumentNode<AreaDatasetsQuery, AreaDatasetsQueryVariables>;
export const DatasetsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"Datasets"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DatasetsInput"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"crs"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Crs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"datasets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetFragment"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetItemFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"DatasetItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"format"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"layers"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Dataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"year"}},{"kind":"Field","name":{"kind":"Name","value":"groups"}},{"kind":"Field","name":{"kind":"Name","value":"openDataUrl"}},{"kind":"Field","name":{"kind":"Name","value":"prefectureId"}},{"kind":"Field","name":{"kind":"Name","value":"prefectureCode"}},{"kind":"Field","name":{"kind":"Name","value":"cityId"}},{"kind":"Field","name":{"kind":"Name","value":"cityCode"}},{"kind":"Field","name":{"kind":"Name","value":"wardId"}},{"kind":"Field","name":{"kind":"Name","value":"wardCode"}},{"kind":"Field","name":{"kind":"Name","value":"prefecture"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"city"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"ward"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"type"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"category"}},{"kind":"Field","name":{"kind":"Name","value":"order"}}]}},{"kind":"Field","name":{"kind":"Name","value":"admin"}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"PlateauDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"crs"},"value":{"kind":"Variable","name":{"kind":"Name","value":"crs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}},{"kind":"Field","name":{"kind":"Name","value":"subname"}},{"kind":"Field","name":{"kind":"Name","value":"plateauSpecMinor"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"majorVersion"}}]}}]}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"RelatedDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}}]}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"GenericDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}}]}}]}}]} as unknown as DocumentNode<DatasetsQuery, DatasetsQueryVariables>;
export const DatasetByIdDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DatasetById"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"crs"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Crs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"node"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Dataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetFragment"}}]}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetItemFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"DatasetItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"format"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"layers"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Dataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"year"}},{"kind":"Field","name":{"kind":"Name","value":"groups"}},{"kind":"Field","name":{"kind":"Name","value":"openDataUrl"}},{"kind":"Field","name":{"kind":"Name","value":"prefectureId"}},{"kind":"Field","name":{"kind":"Name","value":"prefectureCode"}},{"kind":"Field","name":{"kind":"Name","value":"cityId"}},{"kind":"Field","name":{"kind":"Name","value":"cityCode"}},{"kind":"Field","name":{"kind":"Name","value":"wardId"}},{"kind":"Field","name":{"kind":"Name","value":"wardCode"}},{"kind":"Field","name":{"kind":"Name","value":"prefecture"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"city"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"ward"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"type"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"category"}},{"kind":"Field","name":{"kind":"Name","value":"order"}}]}},{"kind":"Field","name":{"kind":"Name","value":"admin"}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"PlateauDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"crs"},"value":{"kind":"Variable","name":{"kind":"Name","value":"crs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}},{"kind":"Field","name":{"kind":"Name","value":"subname"}},{"kind":"Field","name":{"kind":"Name","value":"plateauSpecMinor"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"majorVersion"}}]}}]}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"RelatedDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}}]}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"GenericDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}}]}}]}}]} as unknown as DocumentNode<DatasetByIdQuery, DatasetByIdQueryVariables>;
export const DatasetsByIdsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DatasetsByIds"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"ids"}},"type":{"kind":"NonNullType","type":{"kind":"ListType","type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"crs"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Crs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"ids"},"value":{"kind":"Variable","name":{"kind":"Name","value":"ids"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Dataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetFragment"}}]}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetItemFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"DatasetItem"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"format"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"layers"}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"DatasetFragment"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"Dataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"description"}},{"kind":"Field","name":{"kind":"Name","value":"year"}},{"kind":"Field","name":{"kind":"Name","value":"groups"}},{"kind":"Field","name":{"kind":"Name","value":"openDataUrl"}},{"kind":"Field","name":{"kind":"Name","value":"prefectureId"}},{"kind":"Field","name":{"kind":"Name","value":"prefectureCode"}},{"kind":"Field","name":{"kind":"Name","value":"cityId"}},{"kind":"Field","name":{"kind":"Name","value":"cityCode"}},{"kind":"Field","name":{"kind":"Name","value":"wardId"}},{"kind":"Field","name":{"kind":"Name","value":"wardCode"}},{"kind":"Field","name":{"kind":"Name","value":"prefecture"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"city"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"ward"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}},{"kind":"Field","name":{"kind":"Name","value":"type"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"category"}},{"kind":"Field","name":{"kind":"Name","value":"order"}}]}},{"kind":"Field","name":{"kind":"Name","value":"admin"}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"PlateauDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"crs"},"value":{"kind":"Variable","name":{"kind":"Name","value":"crs"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}},{"kind":"Field","name":{"kind":"Name","value":"subname"}},{"kind":"Field","name":{"kind":"Name","value":"plateauSpecMinor"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"majorVersion"}}]}}]}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"RelatedDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}}]}},{"kind":"InlineFragment","typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"GenericDataset"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"items"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"DatasetItemFragment"}}]}}]}}]}}]} as unknown as DocumentNode<DatasetsByIdsQuery, DatasetsByIdsQueryVariables>;
export const DatasetTypesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"DatasetTypes"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"DatasetTypesInput"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"datasetTypes"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"order"}}]}}]}}]} as unknown as DocumentNode<DatasetTypesQuery, DatasetTypesQueryVariables>;
export const PlateauSpecsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PlateauSpecs"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"plateauSpecs"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"majorVersion"}}]}}]}}]} as unknown as DocumentNode<PlateauSpecsQuery, PlateauSpecsQueryVariables>;