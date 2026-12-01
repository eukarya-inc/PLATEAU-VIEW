import { afterEach, expect, test } from "vitest";

import {
  getLayerPropertyNames,
  getTileJSONPropertyNames,
  getTilesetPropertyNames,
  isPropertyId,
  setLayerPropertyNames,
  toDoubleUnderscoreId,
} from "./attributeConvention";

afterEach(() => {
  delete (window as any).reearth;
});

test("a property ID written with colons is matched in either spelling", () => {
  expect(toDoubleUnderscoreId("uro:BuildingDetailAttribute_uro:city")).toBe(
    "uro__BuildingDetailAttribute_uro__city",
  );
  expect(toDoubleUnderscoreId("gml_id")).toBe("gml_id");

  expect(isPropertyId("bldg:usage", "bldg:usage")).toBe(true);
  expect(isPropertyId("bldg__usage", "bldg:usage")).toBe(true);
  expect(isPropertyId("bldg__usage", "bldg:class", "bldg:usage")).toBe(true);
  expect(isPropertyId("bldg_usage", "bldg:usage")).toBe(false);
  expect(isPropertyId("用途", "bldg:usage")).toBe(false);
});

test("display names are read from tileset.json properties and tilejson.json fields", () => {
  expect(
    getTilesetPropertyNames({
      gml_id: {},
      gen_1: { name: "高さ" },
      fld_1_1_2_rank_code: {
        minimum: 1,
        maximum: 4,
        name: "荒川_浸水ランクコード",
      },
    }),
  ).toEqual({ gen_1: "高さ", fld_1_1_2_rank_code: "荒川_浸水ランクコード" });
  expect(
    getTileJSONPropertyNames([
      { fields: { gen_1: "高さ", urf__function: "urf:function" } },
      { fields: { gen_2: "幅" } },
      {},
    ]),
  ).toEqual({ gen_1: "高さ", urf__function: "urf:function", gen_2: "幅" });
  expect(getTilesetPropertyNames(undefined)).toEqual({});
});

test("the display names of a layer are the registered ones, or those of its tileset", () => {
  (window as any).reearth = {
    layers: {
      findById: (id: string) =>
        id === "tileset" ? { computed: { properties: { gen_1: { name: "高さ" } } } } : undefined,
    },
  };
  setLayerPropertyNames("mvt", { gen_2: "幅" });

  expect(getLayerPropertyNames("tileset")).toEqual({ gen_1: "高さ" });
  expect(getLayerPropertyNames("mvt")).toEqual({ gen_2: "幅" });
  expect(getLayerPropertyNames("other")).toEqual({});
  expect(getLayerPropertyNames(undefined)).toBeUndefined();
});
