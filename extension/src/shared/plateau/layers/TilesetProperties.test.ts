import { afterEach, expect, test } from "vitest";

import { PlateauTilesetProperties } from "./TilesetProperties";

const FLOOD = "淀川水系淀川（国管理区間）_L2（想定最大規模）_浸水ランクコード";
const TSUNAMI = "津波浸水想定_大阪府_浸水ランクコード";

const PROPERTIES: Record<string, { name: string; minimum?: number; maximum?: number }> = {
  bldg_usage: { name: "bldg:usage" },
  bldg_measuredHeight: {
    minimum: 3,
    maximum: 120,
    name: "bldg:measuredHeight",
  },
  fld_1_1_2_rank_code: { minimum: 1, maximum: 4, name: FLOOD },
  tnm_1_rank_code: { minimum: 1, maximum: 3, name: TSUNAMI },
  lsld_2_area_type_code: {
    minimum: 1,
    maximum: 2,
    name: "土砂災害リスク_土石流_区域区分コード",
  },
};
// A legacy tileset has each property under its name.
const LEGACY_PROPERTIES = Object.fromEntries(
  Object.values(PROPERTIES).map(({ name, ...range }) => [name, range]),
);

const tilesetProperties = (
  properties: Record<string, unknown>,
  options?: ConstructorParameters<typeof PlateauTilesetProperties>[1],
) => {
  (window as any).reearth = {
    layers: { findById: () => ({ computed: { properties } }) },
  };
  return new PlateauTilesetProperties("layer", options).value?.filter(p => p.type !== "unknown");
};

const summarize = (properties: ReturnType<typeof tilesetProperties>) =>
  properties?.map(p => p.type !== "unknown" && [p.type, p.displayName, p.availableFeatures]);

afterEach(() => {
  delete (window as any).reearth;
});

test("a property is recognized by its display name and read by its ID", () => {
  const current = tilesetProperties(PROPERTIES);

  expect(current).toHaveLength(Object.keys(PROPERTIES).length);
  expect(summarize(current)).toEqual(summarize(tilesetProperties(LEGACY_PROPERTIES)));
  expect(current?.map(p => p.type === "qualitative" && p.accessor)).toContain(
    'rootProperties["fld_1_1_2_rank_code"]',
  );
  // An ID that is not a known name is not recognized without a display name.
  expect(
    tilesetProperties({
      bldg_usage: {},
      tnm_1_rank_code: { minimum: 1, maximum: 3 },
    }),
  ).toEqual([]);
});

test("an override is asked by property ID, and then by display name", () => {
  const asked: string[] = [];
  const overridden = (properties: Record<string, unknown>, prefix: string) =>
    tilesetProperties(properties, {
      overrideProperty: propertyName => {
        asked.push(propertyName);
        return propertyName.startsWith(prefix) ? { displayName: "津波（独自）" } : undefined;
      },
    })
      ?.filter(p => p.type !== "unknown" && p.displayName === "津波（独自）")
      .map(p => p.name);

  expect(overridden(LEGACY_PROPERTIES, "津波浸水想定")).toEqual([TSUNAMI]);
  expect(overridden(PROPERTIES, "tnm_")).toEqual(["tnm_1_rank_code"]);
  asked.length = 0;
  expect(overridden(PROPERTIES, "津波浸水想定")).toEqual(["tnm_1_rank_code"]);
  expect(asked.indexOf("tnm_1_rank_code")).toBeLessThan(asked.indexOf(TSUNAMI));
});
