import { afterEach, expect, test } from "vitest";

import { PlateauTilesetProperties } from "./TilesetProperties";

const RIVER = "淀川水系淀川・宇治川・木津川・桂川（国管理区間）";
const AREA = "大阪府";
const FLOOD = `${RIVER}_L2（想定最大規模）_浸水ランクコード`;
const TSUNAMI = `津波浸水想定_${AREA}_浸水ランクコード`;

const LEGACY_PROPERTIES = {
  "bldg:usage": {},
  "bldg:measuredHeight": { minimum: 3, maximum: 120 },
  "bldg:storeysBelowGround": { minimum: 0, maximum: 3 },
  "uro:BuildingDetailAttribute_uro:buildingStructureType": {},
  [FLOOD]: { minimum: 1, maximum: 4 },
  [TSUNAMI]: { minimum: 1, maximum: 3 },
  土砂災害リスク_急傾斜地の崩落_区域区分コード: { minimum: 1, maximum: 2 },
  土砂災害リスク_土石流_区域区分コード: { minimum: 1, maximum: 2 },
  土砂災害リスク_地すべり_区域区分コード: { minimum: 1, maximum: 2 },
};

const PROPERTIES = {
  bldg__usage: { name: "bldg:usage" },
  bldg__measuredHeight: { minimum: 3, maximum: 120, name: "bldg:measuredHeight" },
  bldg__storeysBelowGround: { minimum: 0, maximum: 3, name: "bldg:storeysBelowGround" },
  uro__BuildingDetailAttribute_uro__buildingStructureType: {
    name: "uro:BuildingDetailAttribute_uro:buildingStructureType",
  },
  fld_1_1_2_rank_code: { minimum: 1, maximum: 4, name: FLOOD },
  tnm_1_rank_code: { minimum: 1, maximum: 3, name: TSUNAMI },
  lsld_1_area_type_code: {
    minimum: 1,
    maximum: 2,
    name: "土砂災害リスク_急傾斜地の崩落_区域区分コード",
  },
  lsld_2_area_type_code: {
    minimum: 1,
    maximum: 2,
    name: "土砂災害リスク_土石流_区域区分コード",
  },
  lsld_3_area_type_code: {
    minimum: 1,
    maximum: 2,
    name: "土砂災害リスク_地すべり_区域区分コード",
  },
};

const mockLayers = (layers: Record<string, Record<string, unknown>>) => {
  (window as any).reearth = {
    layers: {
      findById: (id: string) => ({ computed: { properties: layers[id] } }),
    },
  };
};

afterEach(() => {
  delete (window as any).reearth;
});

const summarize = (properties: PlateauTilesetProperties) =>
  properties.value
    ?.filter(p => p.type !== "unknown")
    .map(({ type, displayName, availableFeatures }) => ({ type, displayName, availableFeatures }));

test("properties with double-underscore or generated IDs are recognized as their legacy counterparts", () => {
  mockLayers({ legacy: LEGACY_PROPERTIES, current: PROPERTIES });

  const legacy = summarize(new PlateauTilesetProperties("legacy"));
  const current = summarize(new PlateauTilesetProperties("current"));

  expect(legacy).toHaveLength(Object.keys(LEGACY_PROPERTIES).length);
  expect(current).toEqual(legacy);
});

test("the accessor of a named property refers to its ID", () => {
  mockLayers({ current: PROPERTIES });

  const flood = new PlateauTilesetProperties("current").value?.find(
    p => p.name === "fld_1_1_2_rank_code",
  );

  expect(flood?.displayName).toBe(FLOOD.replaceAll("_", " "));
  expect(flood?.type === "qualitative" && flood.accessor).toBe(
    'rootProperties["fld_1_1_2_rank_code"]',
  );
});

test("a risk property is recognized by its ID when it has no display name", () => {
  mockLayers({
    current: {
      fld_1_1_2_rank_code: { minimum: 1, maximum: 4 },
      lsld_2_area_type_code: { minimum: 1, maximum: 2 },
    },
  });

  expect(summarize(new PlateauTilesetProperties("current"))).toEqual([
    {
      type: "qualitative",
      displayName: "浸水ランク",
      availableFeatures: ["color", "floodFilter"],
    },
    {
      type: "qualitative",
      displayName: "土石流",
      availableFeatures: ["color"],
    },
  ]);
});

test("an override is asked by property ID, which is the Japanese name in a legacy tileset", () => {
  mockLayers({ legacy: LEGACY_PROPERTIES, current: PROPERTIES });
  const asked: Record<string, string[]> = { legacy: [], current: [] };
  const titled = (layer: "legacy" | "current", prefix: string) =>
    new PlateauTilesetProperties(layer, {
      overrideProperty: propertyName => {
        asked[layer].push(propertyName);
        return propertyName.startsWith(prefix) ? { displayName: "津波（独自）" } : undefined;
      },
    }).value?.filter(p => p.type !== "unknown" && p.displayName === "津波（独自）");

  expect(titled("legacy", "津波浸水想定")?.map(p => p.name)).toEqual([TSUNAMI]);
  expect(titled("current", "tnm_")?.map(p => p.name)).toEqual(["tnm_1_rank_code"]);
  expect(asked.legacy).toContain(FLOOD);
  expect(asked.current).toContain("fld_1_1_2_rank_code");
  expect(asked.current).not.toContain(FLOOD);
  expect(asked.current).toContain("bldg__usage");
  expect(asked.current).not.toContain("bldg:usage");
});

test("a property is recognized by its ID when it has no display name", () => {
  mockLayers({ current: { bldg__usage: {}, bldg__measuredHeight: { minimum: 3, maximum: 120 } } });

  expect(summarize(new PlateauTilesetProperties("current"))).toEqual([
    { type: "qualitative", displayName: "用途", availableFeatures: ["color"] },
    {
      type: "number",
      displayName: "bldgmeasuredHeight",
      availableFeatures: ["color", "buildingFilter"],
    },
  ]);
});
