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

type Options = Parameters<typeof makePropertyForFeatureInspector>[0];

const rows = (options: Pick<Options, "features"> & Partial<Options>) =>
  makePropertyForFeatureInspector({
    layer: undefined,
    featureType: "bldg:Building",
    version: 4,
    ...options,
  }).map(row => ({ name: row?.name, values: row?.values }));

test("a property is labelled by its display name: the one of its feature, or else of its layer", () => {
  const options = {
    features: [
      {
        properties: { gen_1: 1, gen_2: 2, fld_1_1_2_rank: "0.5m未満" },
        metaData: {
          propertyNames: {
            gen_1: "階数",
            fld_1_1_2_rank: "荒川_L2_浸水ランク",
          },
        },
      },
    ],
    propertyNames: { gen_1: "古い名前", gen_2: "面積" },
  };
  const expected = [
    { name: "階数", values: [1] },
    { name: "面積", values: [2] },
    { name: "荒川L2浸水ランク", values: ["0.5m未満"] },
  ];

  expect(rows(options)).toEqual(expected);
  expect(
    rows({
      ...options,
      builtin: true,
      layer: { type: "BUILDING_LAYER" } as any,
    }),
  ).toEqual(expected);
});

test("a label is the dictionary entry of the display name, or else of the ID", () => {
  attributesMap.set(
    4,
    new Map([
      ["urf:function", { description: "機能" }],
      ["gml_id", { description: "ID" }],
    ]),
  );

  expect(
    rows({
      features: [
        {
          properties: {
            urf_function: "商業地域",
            urf_custom: "a",
            gml_id: "b",
          },
        },
      ],
      propertyNames: { urf_function: "urf:function", urf_custom: "urf:custom" },
    }),
  ).toEqual([
    { name: "機能", values: ["商業地域"] },
    { name: "urf:custom", values: ["a"] },
    { name: "ID", values: ["b"] },
  ]);
});

test("an inspector setting reads a property by its ID and labels it as the list does", () => {
  attributesMap.set(4, new Map([["bldg:Building_bldg:usage", { description: "用途" }]]));
  const jsonPaths = ["$.bldg_usage", "$.bldg_class", "$['bldg:usage']"];

  expect(
    rows({
      features: [
        {
          properties: { bldg_usage: "住宅", bldg_class: "普通建物" },
          metaData: {
            propertyNames: {
              bldg_usage: "bldg:usage",
              bldg_class: "bldg:class",
            },
          },
        },
      ],
      featureInspector: {
        emphasisProperty: {
          properties: jsonPaths.map(jsonPath => ({
            jsonPath,
            visible: true,
          })),
        },
      } as any,
    }),
  ).toEqual([
    { name: "用途", values: ["住宅"] },
    { name: "bldg:class", values: ["普通建物"] },
  ]);
});
