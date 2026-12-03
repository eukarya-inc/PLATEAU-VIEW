// A property is read by its ID, which is never rewritten. Where the ID is not the name of the
// property (`bldg_usage`, `gen_3`), the data states a display name. The name labels the property,
// and a reference that is no ID of the data (a styling rule, a known property) is matched by it.

/** Display names of the properties of a layer, keyed by property ID. */
export type PropertyNames = Record<string, string>;

/** Returns the display names stated by the `properties` of a `tileset.json`. */
export const getTilesetPropertyNames = (properties: unknown): PropertyNames => {
  if (!properties || typeof properties !== "object") return {};
  return Object.fromEntries(
    Object.entries(properties)
      .map(([id, entry]) => [id, entry?.name])
      .filter(([, name]) => typeof name === "string" && name),
  );
};

/** Returns the display names that the `tileset.json` of a layer states. */
export const getLayerPropertyNames = (layerId: string | undefined): PropertyNames | undefined => {
  if (!layerId) return;
  return getTilesetPropertyNames(window.reearth?.layers?.findById?.(layerId)?.computed?.properties);
};
