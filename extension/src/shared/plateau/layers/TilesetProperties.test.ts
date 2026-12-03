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
  bldg_usage: { name: "bldg:usage" },
  bldg_measuredHeight: { minimum: 3, maximum: 120, name: "bldg:measuredHeight" },
  bldg_storeysBelowGround: { minimum: 0, maximum: 3, name: "bldg:storeysBelowGround" },
  uro_BuildingDetailAttribute_uro_buildingStructureType: {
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

test("properties are recognized by their display names as their legacy counterparts", () => {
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

test("an override is asked by property ID, and then by display name", () => {
  mockLayers({ legacy: LEGACY_PROPERTIES, current: PROPERTIES });
  const asked: Record<string, string[]> = { legacy: [], current: [] };
  const titled = (layer: "legacy" | "current", prefix: string) =>
    new PlateauTilesetProperties(layer, {
      overrideProperty: propertyName => {
        asked[layer].push(propertyName);
        return propertyName.startsWith(prefix) ? { displayName: "津波（独自）" } : undefined;
      },
    }).value?.filter(p => p.type !== "unknown" && p.displayName === "津波（独自）");

  // An override written for the legacy name applies to the property of that display name.
  expect(titled("legacy", "津波浸水想定")?.map(p => p.name)).toEqual([TSUNAMI]);
  expect(titled("current", "津波浸水想定")?.map(p => p.name)).toEqual(["tnm_1_rank_code"]);
  expect(titled("current", "tnm_")?.map(p => p.name)).toEqual(["tnm_1_rank_code"]);
  expect(asked.current.indexOf("tnm_1_rank_code")).toBeLessThan(asked.current.indexOf(TSUNAMI));
});

test("a property with neither a known ID nor a known display name is not recognized", () => {
  mockLayers({
    current: { bldg_usage: {}, fld_1_1_2_rank_code: { minimum: 1, maximum: 4 } },
  });

  expect(summarize(new PlateauTilesetProperties("current"))).toEqual([]);
});
