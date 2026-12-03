import { afterEach, expect, test } from "vitest";

import { getLayerPropertyNames, getTilesetPropertyNames } from "./attributeConvention";

afterEach(() => {
  delete (window as any).reearth;
});

test("display names are read from tileset.json properties", () => {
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
  expect(getTilesetPropertyNames(undefined)).toEqual({});
});

test("the display names of a layer are those of its tileset", () => {
  (window as any).reearth = {
    layers: {
      findById: (id: string) =>
        id === "tileset" ? { computed: { properties: { gen_1: { name: "高さ" } } } } : undefined,
    },
  };

  expect(getLayerPropertyNames("tileset")).toEqual({ gen_1: "高さ" });
  expect(getLayerPropertyNames("other")).toEqual({});
  expect(getLayerPropertyNames(undefined)).toBeUndefined();
});
