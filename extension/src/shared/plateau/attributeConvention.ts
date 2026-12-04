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

type NamedFeature = {
  properties?: Record<string, any>;
  metaData?: { propertyNames?: PropertyNames };
};

/**
 * Returns the ID of the property that `ref` refers to: `ref` itself when `properties` has a
 * property of that ID, or else the ID of the property whose display name is `ref`.
 */
export const resolvePropertyId = (
  properties: Record<string, unknown> | undefined,
  names: PropertyNames | undefined,
  ref: string,
): string | undefined => {
  if (!properties) return;
  if (ref in properties) return ref;
  if (!names) return;
  return Object.keys(names).find(id => names[id] === ref && id in properties);
};

/** Returns the value of the first of `refs` that refers to a property of `feature` with a value. */
export const readProperty = (feature: NamedFeature | undefined, ...refs: string[]): any => {
  for (const ref of refs) {
    const id = resolvePropertyId(feature?.properties, feature?.metaData?.propertyNames, ref);
    const value = id === undefined ? undefined : feature?.properties?.[id];
    if (value != null && value !== "") return value;
  }
  return;
};
