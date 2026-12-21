import { Provider, createStore } from "jotai";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { fetchShare } from "../../shared/sharedAtoms";

import { HeatmapLayer, createHeatmapLayer } from "./HeatmapLayer";

// Each mesh has a different maximum, as in the census data.
const THRESHOLDS: Record<string, number> = { "5339": 3000, "5340": 700, "5440": 5000 };

vi.mock("../heatmap", () => ({
  parseCSVAsync: async (code: string) => ({
    maxValue: THRESHOLDS[code] * 2,
    outlierThreshold: THRESHOLDS[code],
  }),
  createMeshDataAsync: async () => ({}),
  createMeshImageData: () => undefined,
}));

let root: Root;
let listeners: Set<(e: { layerId: string }) => void>;
let layerCount: number;

beforeEach(() => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  window.localStorage.clear();
  fetchShare(); // Reset the shared store
  listeners = new Set();
  layerCount = 0;
  const on = (_: string, cb: any) => listeners.add(cb);
  const off = (_: string, cb: any) => listeners.delete(cb);
  (window as any).reearth = {
    apiVersion: "2.0.0",
    on,
    off,
    layers: { add: () => `layer-${layerCount++}`, override: vi.fn(), delete: vi.fn(), on, off },
  };
  vi.stubGlobal("fetch", async (url: string) => ({ text: async () => url.split("/").pop() }));
});

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.useRealTimers();
  delete (window as any).reearth;
});

const setup = async (dataId = "population-4") => {
  const store = createStore();
  const codes = Object.keys(THRESHOLDS);
  const layer = createHeatmapLayer({
    id: dataId,
    datasetId: "population",
    dataId,
    shareId: "test",
    getUrl: code => `/${code}`,
    codes,
    parserOptions: { codeColumn: 0, valueColumn: 4 },
  } as Parameters<typeof createHeatmapLayer>[0]);
  root = createRoot(document.createElement("div"));
  await act(async () => {
    root.render(
      <Provider store={store}>
        <HeatmapLayer {...(layer as any)} />
      </Provider>,
    );
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
  const colorScheme = store.get(layer.colorSchemeAtom);
  if (colorScheme?.type !== "quantitative") throw new Error();
  return {
    store,
    layer,
    colorScheme,
    // The engine sends this when a mesh enters or leaves the view frustum.
    changeVisibility: (code: string) =>
      act(async () => {
        listeners.forEach(cb => cb({ layerId: `layer-${codes.indexOf(code)}` }));
        await vi.advanceTimersByTimeAsync(0);
      }),
  };
};

test("the ranges follow the loaded meshes until the user changes them", async () => {
  const { store, layer, colorScheme, changeVisibility } = await setup();

  await changeVisibility("5340");
  expect(store.get(colorScheme.colorRangeAtom)).toEqual([0, 700]);
  await changeVisibility("5339");
  expect(store.get(colorScheme.colorRangeAtom)).toEqual([0, 3000]);
  expect(store.get(layer.contourSpacingAtom)).toBe(150);
});

test("a mesh loaded by a camera move keeps the values set by the user", async () => {
  const { store, layer, colorScheme, changeVisibility } = await setup();
  await changeVisibility("5339");

  store.set(colorScheme.colorRangeAtom, [50, 200]);
  store.set(layer.contourSpacingAtom, 20);
  await changeVisibility("5339"); // Loaded again
  await changeVisibility("5440"); // Loaded for the first time

  expect(store.get(colorScheme.colorRangeAtom)).toEqual([50, 200]);
  expect(store.get(layer.contourSpacingAtom)).toBe(20);
  // The slider can still reach the maximum of the new mesh.
  expect(store.get(colorScheme.valueRangeAtom)).toEqual([0, 10000]);
});

test("the user's range is restored only for the layer it was set on", async () => {
  const first = await setup();
  await first.changeVisibility("5339");
  first.store.set(first.colorScheme.colorRangeAtom, [50, 200]);
  act(() => root.unmount());

  layerCount = 0;
  const restored = await setup();
  await restored.changeVisibility("5440");
  expect(restored.store.get(restored.colorScheme.colorRangeAtom)).toEqual([50, 200]);
  act(() => root.unmount());

  layerCount = 0;
  const another = await setup("population-7");
  await another.changeVisibility("5440");
  expect(another.store.get(another.colorScheme.colorRangeAtom)).toEqual([0, 5000]);
});
