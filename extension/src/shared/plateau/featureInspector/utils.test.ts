import { afterEach, expect, test } from "vitest";

import { attributesMap } from "./loadAttributes";
import { makePropertyForFeatureInspector, parseProcess } from "./utils";

afterEach(() => {
  attributesMap.clear();
});

test("parseProcess", () => {
  expect(parseProcess("[1 || value, result]")).toEqual({
    conditions: ["1", "value"],
    result: "result",
  });
  expect(parseProcess("[1, result]")).toEqual({
    conditions: ["1"],
    result: "result",
  });
  expect(parseProcess("[, result]")).toEqual({
    conditions: [""],
    result: "result",
  });
  expect(parseProcess("abc")).toBeUndefined();
});

const rows = (
  feature: Parameters<typeof makePropertyForFeatureInspector>[0]["features"][number],
  propertyNames?: Record<string, string>,
) =>
  makePropertyForFeatureInspector({
    features: [feature],
    layer: undefined,
    featureType: "bldg:Building",
    version: 4,
    propertyNames,
  }).map(row => ({ name: row?.name, values: row?.values }));

test("a property is listed under the display name its feature states", () => {
  expect(
    rows({
      properties: { gen_3: "1.2", fld_1_1_2_rank: "0.5m未満" },
      metaData: {
        propertyNames: { gen_3: "延べ面積換算係数", fld_1_1_2_rank: "荒川_L2_浸水ランク" },
      },
    }),
  ).toEqual([
    { name: "延べ面積換算係数", values: ["1.2"] },
    { name: "荒川L2浸水ランク", values: ["0.5m未満"] },
  ]);
});

test("the display names of a feature take precedence over the ones of its layer", () => {
  expect(
    rows(
      { properties: { gen_1: 1, gen_2: 2 }, metaData: { propertyNames: { gen_1: "階数" } } },
      { gen_1: "古い名前", gen_2: "面積" },
    ),
  ).toEqual([
    { name: "階数", values: [1] },
    { name: "面積", values: [2] },
  ]);
});

test("the built-in list labels a property by its display name", () => {
  const properties = makePropertyForFeatureInspector({
    features: [
      {
        properties: { gen_3: "1.2", fld_1_1_2_rank: "0.5m未満" },
        metaData: {
          propertyNames: { gen_3: "延べ面積換算係数", fld_1_1_2_rank: "荒川_L2_浸水ランク" },
        },
      },
    ],
    layer: { type: "BUILDING_LAYER", title: "建築物モデル" } as any,
    builtin: true,
    featureType: "bldg:Building",
    version: 4,
  });

  expect(properties.map(row => ({ name: row?.name, values: row?.values }))).toEqual([
    { name: "延べ面積換算係数", values: ["1.2"] },
    { name: "荒川L2浸水ランク", values: ["0.5m未満"] },
  ]);
});

test("an inspector setting reads a property by its ID and labels it by its display name", () => {
  const properties = makePropertyForFeatureInspector({
    features: [
      { properties: { gen_3: "1.2" }, metaData: { propertyNames: { gen_3: "延べ面積換算係数" } } },
    ],
    layer: undefined,
    featureInspector: {
      emphasisProperty: {
        properties: [
          { jsonPath: "$.gen_3", visible: true },
          { jsonPath: "$['延べ面積換算係数']", visible: true },
        ],
      },
    } as any,
    featureType: "bldg:Building",
    version: 4,
  });

  expect(properties.map(row => ({ name: row?.name, values: row?.values }))).toEqual([
    { name: "延べ面積換算係数", values: ["1.2"] },
  ]);
});

test("a property is labelled by the dictionary entry of its display name, or else of its ID", () => {
  attributesMap.set(
    4,
    new Map([
      ["urf:function", { description: "機能" }],
      ["gml_id", { description: "ID" }],
    ]),
  );

  // The display names are the ones of the layer, as `tilejson.json` states them.
  expect(
    rows(
      {
        properties: {
          urf__function: "商業地域",
          urf__custom: "a",
          gml_id: "b",
          other_key: "c",
        },
      },
      { urf__function: "urf:function", urf__custom: "urf:custom" },
    ),
  ).toEqual([
    { name: "機能", values: ["商業地域"] },
    { name: "urf:custom", values: ["a"] },
    { name: "ID", values: ["b"] },
    { name: "otherkey", values: ["c"] },
  ]);
});

test("an inspector setting labels a property by the dictionary entry of its display name", () => {
  attributesMap.set(4, new Map([["bldg:Building_bldg:usage", { description: "用途" }]]));

  const properties = makePropertyForFeatureInspector({
    features: [
      {
        properties: { bldg__usage: "住宅", bldg__class: "普通建物" },
        metaData: { propertyNames: { bldg__usage: "bldg:usage", bldg__class: "bldg:class" } },
      },
    ],
    layer: undefined,
    featureInspector: {
      emphasisProperty: {
        properties: [
          { jsonPath: "$.bldg__usage", visible: true },
          { jsonPath: "$.bldg__class", visible: true },
          { jsonPath: "$['bldg:usage']", visible: true },
        ],
      },
    } as any,
    featureType: "bldg:Building",
    version: 4,
  });

  expect(properties.map(row => ({ name: row?.name, values: row?.values }))).toEqual([
    { name: "用途", values: ["住宅"] },
    { name: "bldg:class", values: ["普通建物"] },
  ]);
});
