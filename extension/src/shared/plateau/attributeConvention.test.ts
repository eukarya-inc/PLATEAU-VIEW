import { afterEach, expect, test } from "vitest";

import { getLayerPropertyNames } from "./attributeConvention";

afterEach(() => {
  delete (window as any).reearth;
});

test("the display names of a layer are the ones its tileset.json properties state", () => {
  const properties = {
    gml_id: {},
    gen_1: { name: "高さ" },
    fld_1_1_2_rank_code: {
      minimum: 1,
      maximum: 4,
      name: "荒川_浸水ランクコード",
    },
  };
  (window as any).reearth = {
    layers: {
      findById: (id: string) => (id === "tileset" ? { computed: { properties } } : undefined),
    },
  };

  expect(getLayerPropertyNames("tileset")).toEqual({
    gen_1: "高さ",
    fld_1_1_2_rank_code: "荒川_浸水ランクコード",
  });
  expect(getLayerPropertyNames("other")).toEqual({});
  expect(getLayerPropertyNames(undefined)).toBeUndefined();
});
