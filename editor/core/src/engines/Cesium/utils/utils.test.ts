import { Cesium3DTileFeature } from "cesium";
import { expect, test } from "vitest";

import {
  convertCesium3DTileFeatureMetaData,
  convertCesium3DTileFeaturePropertyNames,
} from "./utils";

const featureOf = (metadataClass: unknown) =>
  ({
    content: { batchTable: { _propertyTable: { class: metadataClass } } },
  } as unknown as Cesium3DTileFeature);

test("the property names of a feature are the names its metadata class states", () => {
  const metadataClass = {
    properties: {
      gen_1: { name: "階数" },
      fld_1_1_2_rank: { name: "荒川_L2_浸水ランク" },
      gml_id: {},
      empty: { name: "" },
    },
  };

  const names = convertCesium3DTileFeaturePropertyNames(featureOf(metadataClass));

  expect(names).toEqual({ gen_1: "階数", fld_1_1_2_rank: "荒川_L2_浸水ランク" });
  expect(convertCesium3DTileFeaturePropertyNames(featureOf(metadataClass))).toBe(names);
  expect(convertCesium3DTileFeatureMetaData(featureOf(metadataClass))).toEqual({
    propertyNames: names,
  });
});

test("a feature without named properties has no property names", () => {
  const unnamed = featureOf({ properties: { gml_id: {} } });
  const withoutClass = { content: { batchTable: {} } } as unknown as Cesium3DTileFeature;

  expect(convertCesium3DTileFeaturePropertyNames(unnamed)).toBeUndefined();
  expect(convertCesium3DTileFeatureMetaData(unnamed)).toBeUndefined();
  expect(convertCesium3DTileFeaturePropertyNames(withoutClass)).toBeUndefined();
});
