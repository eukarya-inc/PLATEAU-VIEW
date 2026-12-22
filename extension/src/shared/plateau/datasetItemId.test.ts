import { expect, test } from "vitest";

import {
  findDatasetItemById,
  findSettingForItem,
  hasItemsToShow,
  toChoiceItemId,
  toCrsAgnosticItemId,
} from "./datasetItemId";

test("toCrsAgnosticItemId", () => {
  expect(toCrsAgnosticItemId("d_13101_bldg_lod2")).toBe("d_13101_bldg_lod2");
  expect(toCrsAgnosticItemId("d_13101_bldg_lod2_jgd2024")).toBe("d_13101_bldg_lod2");
  expect(toCrsAgnosticItemId("d_13101_bldg_lod2_no_texture_jgd2024_full")).toBe(
    "d_13101_bldg_lod2_no_texture_full",
  );
  expect(toCrsAgnosticItemId("d_13101_bldg_lod2_full")).toBe("d_13101_bldg_lod2_full");
  // only the CRS segment of the item, not a match elsewhere in the ID
  expect(toCrsAgnosticItemId("d_jgd2024_bldg_lod2")).toBe("d_jgd2024_bldg_lod2");
});

test("findDatasetItemById of sample data", () => {
  // the IDs of sample data have "__sample" after the dataset ID
  const jgd2011 = [{ id: "di_13999_bldg__sample_lod1" }, { id: "di_13999_bldg__sample_lod2" }];
  const jgd2024 = [
    { id: "di_13999_bldg__sample_lod1_jgd2024" },
    { id: "di_13999_bldg__sample_lod2_jgd2024" },
  ];
  expect(toCrsAgnosticItemId("di_13999_bldg__sample_lod2_jgd2024")).toBe(
    "di_13999_bldg__sample_lod2",
  );
  expect(findDatasetItemById(jgd2024, "di_13999_bldg__sample_lod2")).toBe(jgd2024[1]);
  expect(findDatasetItemById(jgd2011, "di_13999_bldg__sample_lod2_jgd2024")).toBe(jgd2011[1]);
});

test("findDatasetItemById of use case data", () => {
  // the ID of a use case item is the ID of its row in CMS, plus "_jgd2024" for the JGD2024
  // version; an item without a JGD2024 version is in the lists of both CRSs
  const jgd2011 = [
    { id: "di_01kbfd1m926z8bqwmar6kj2g7g" },
    { id: "di_01kbfd4nc32e11t4kdms0epdn5" },
  ];
  const jgd2024 = [
    { id: "di_01kbfd1m926z8bqwmar6kj2g7g_jgd2024" },
    { id: "di_01kbfd4nc32e11t4kdms0epdn5" },
  ];
  expect(findDatasetItemById(jgd2024, "di_01kbfd1m926z8bqwmar6kj2g7g")).toBe(jgd2024[0]);
  expect(findDatasetItemById(jgd2011, "di_01kbfd1m926z8bqwmar6kj2g7g_jgd2024")).toBe(jgd2011[0]);
  expect(findDatasetItemById(jgd2024, "di_01kbfd4nc32e11t4kdms0epdn5")).toBe(jgd2024[1]);
});

test("findDatasetItemById", () => {
  const jgd2011 = [{ id: "d_bldg_lod1" }, { id: "d_bldg_lod2" }];
  const jgd2024 = [{ id: "d_bldg_lod1_jgd2024" }, { id: "d_bldg_lod2_jgd2024" }];

  expect(findDatasetItemById(jgd2011, "d_bldg_lod2")).toBe(jgd2011[1]);
  expect(findDatasetItemById(jgd2024, "d_bldg_lod2")).toBe(jgd2024[1]);
  expect(findDatasetItemById(jgd2011, "d_bldg_lod2_jgd2024")).toBe(jgd2011[1]);
  expect(findDatasetItemById(jgd2011, "d_bldg_lod3")).toBeUndefined();
  expect(findDatasetItemById(jgd2011, undefined)).toBeUndefined();
  // an exact match wins over a match in another CRS
  const mixed = [{ id: "d_mvt" }, { id: "d_bldg_lod2" }, { id: "d_bldg_lod2_jgd2024" }];
  expect(findDatasetItemById(mixed, "d_bldg_lod2_jgd2024")).toBe(mixed[2]);
});

test("findDatasetItemById across attribute sets", () => {
  // an LOD can have only the _full item in one CRS and only the default one in the other
  const jgd2024 = [{ id: "d_bldg_lod1_jgd2024" }, { id: "d_bldg_lod2_jgd2024_full" }];
  expect(findDatasetItemById(jgd2024, "d_bldg_lod2")).toBe(jgd2024[1]);
  const jgd2011 = [{ id: "d_bldg_lod2_full" }];
  expect(findDatasetItemById(jgd2011, "d_bldg_lod2_jgd2024")).toBe(jgd2011[0]);
  // a match in the same attribute set wins
  const both = [{ id: "d_bldg_lod2_full" }, { id: "d_bldg_lod2" }];
  expect(findDatasetItemById(both, "d_bldg_lod2_jgd2024")).toBe(both[1]);
  expect(findDatasetItemById(both, "d_bldg_lod2_jgd2024_full")).toBe(both[0]);
  expect(toChoiceItemId("d_bldg_lod2_jgd2024_full")).toBe("d_bldg_lod2");
});

test("findSettingForItem", () => {
  const settings = [
    { datasetId: "d", dataId: "d_bldg_lod2_full" },
    { datasetId: "d", dataId: "d_bldg_lod2" },
    { datasetId: "e", dataId: "d_bldg_lod1" },
  ];
  expect(findSettingForItem(settings, "d", "d_bldg_lod2")).toBe(settings[1]);
  expect(findSettingForItem(settings, "d", "d_bldg_lod2_jgd2024")).toBe(settings[1]);
  expect(findSettingForItem(settings, "d", "d_bldg_lod2_jgd2024_full")).toBe(settings[0]);
  expect(findSettingForItem(settings, "d", "d_bldg_lod1_jgd2024")).toBeUndefined();
  expect(findSettingForItem(settings, undefined, "d_bldg_lod1_jgd2024")).toBe(settings[2]);
  expect(findSettingForItem(settings, "d", undefined)).toBeUndefined();
  // a JGD2024 setting is never used for a JGD2011 item
  const jgd2024Only = [
    { datasetId: "d", dataId: "d_bldg_lod2_jgd2024" },
    { datasetId: "d", dataId: "d_bldg_lod2_jgd2024_full" },
  ];
  expect(findSettingForItem(jgd2024Only, "d", "d_bldg_lod2")).toBeUndefined();
  expect(findSettingForItem(jgd2024Only, "d", "d_bldg_lod2_full")).toBeUndefined();
  expect(findSettingForItem(jgd2024Only, "d", "d_bldg_lod2_jgd2024_full")).toBe(jgd2024Only[1]);
  expect(findSettingForItem(jgd2024Only.slice(0, 1), "d", "d_bldg_lod2_jgd2024_full")).toBe(
    jgd2024Only[0],
  );
});

test("hasItemsToShow", () => {
  expect(hasItemsToShow({ __typename: "PlateauDataset", items: [] })).toBe(false);
  expect(hasItemsToShow({ __typename: "PlateauDataset", items: [{}] })).toBe(true);
  expect(hasItemsToShow({ __typename: "GenericDataset", items: [] })).toBe(true);
  expect(hasItemsToShow({ __typename: "GenericDataset", items: [], allItems: [] })).toBe(true);
  // sample data that has items only in another CRS
  expect(hasItemsToShow({ __typename: "GenericDataset", items: [], allItems: [{}] })).toBe(false);
  expect(hasItemsToShow({ __typename: "GenericDataset", items: [{}], allItems: [{}, {}] })).toBe(
    true,
  );
  expect(hasItemsToShow({ __typename: "RelatedDataset", items: [] })).toBe(true);
});
