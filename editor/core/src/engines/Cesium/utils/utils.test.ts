import { Cesium3DTileFeature } from "cesium";
import { expect, test } from "vitest";

import { convertCesium3DTileFeatureMetaData } from "./utils";

const featureOf = (metadataClass?: unknown) =>
  ({
    content: { batchTable: { _propertyTable: { class: metadataClass } } },
  }) as unknown as Cesium3DTileFeature;

test("the metaData of a feature holds the names its metadata class states, if any", () => {
  const metadataClass = {
    properties: { gen_1: { name: "階数" }, gml_id: {}, empty: { name: "" } },
  };

  const metaData = convertCesium3DTileFeatureMetaData(featureOf(metadataClass));

  expect(metaData).toEqual({ propertyNames: { gen_1: "階数" } });
  expect(convertCesium3DTileFeatureMetaData(featureOf(metadataClass))).toBe(metaData);
  expect(
    convertCesium3DTileFeatureMetaData(featureOf({ properties: { gml_id: {} } })),
  ).toBeUndefined();
  expect(convertCesium3DTileFeatureMetaData(featureOf())).toBeUndefined();
});
