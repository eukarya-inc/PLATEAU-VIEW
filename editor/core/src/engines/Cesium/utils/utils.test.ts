import { Cesium3DTileFeature } from "cesium";
import { expect, test } from "vitest";

import { convertCesium3DTileFeatureMetaData } from "./utils";

const featureOf = (metadataClass: unknown) =>
  ({
    content: { batchTable: { _propertyTable: { class: metadataClass } } },
  }) as unknown as Cesium3DTileFeature;

test("the metaData of a feature holds the names its metadata class states", () => {
  const metadataClass = {
    properties: {
      gen_1: { name: "階数" },
      fld_1_1_2_rank: { name: "荒川_L2_浸水ランク" },
      gml_id: {},
      empty: { name: "" },
    },
  };

  const metaData = convertCesium3DTileFeatureMetaData(featureOf(metadataClass));

  expect(metaData).toEqual({
    propertyNames: { gen_1: "階数", fld_1_1_2_rank: "荒川_L2_浸水ランク" },
  });
  expect(convertCesium3DTileFeatureMetaData(featureOf(metadataClass))).toBe(metaData);
});

test("a feature without named properties has no metaData", () => {
  const unnamed = featureOf({ properties: { gml_id: {} } });
  const withoutClass = { content: { batchTable: {} } } as unknown as Cesium3DTileFeature;

  expect(convertCesium3DTileFeatureMetaData(unnamed)).toBeUndefined();
  expect(convertCesium3DTileFeatureMetaData(withoutClass)).toBeUndefined();
});
