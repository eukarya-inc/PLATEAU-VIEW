// A property is read and matched by its ID, which is never rewritten. Where the ID is not the
// name of the property (`bldg__usage`, `gen_3`), the data states a display name for the label.

/** Display names of the properties of a layer, keyed by property ID. */
export type PropertyNames = Record<string, string>;

const layerPropertyNames = new Map<string, PropertyNames>();

/** Returns the display names stated by the `properties` of a `tileset.json`. */
export const getTilesetPropertyNames = (properties: unknown): PropertyNames => {
  if (!properties || typeof properties !== "object") return {};
  return Object.fromEntries(
    Object.entries(properties)
      .map(([id, entry]) => [id, entry?.name])
      .filter(([, name]) => typeof name === "string" && name),
  );
};

/** Returns the display names stated by the `vector_layers` of a `tilejson.json`. */
export const getTileJSONPropertyNames = (
  vectorLayers: { fields?: Record<string, unknown> }[] | undefined,
): PropertyNames =>
  Object.fromEntries(
    (vectorLayers ?? [])
      .flatMap(layer => Object.entries(layer.fields ?? {}))
      .filter(([, name]) => typeof name === "string" && name),
  ) as PropertyNames;

export const setLayerPropertyNames = (layerId: string, names: PropertyNames) => {
  layerPropertyNames.set(layerId, names);
};

/** Returns the registered display names of a layer, or else the ones its `tileset.json` states. */
export const getLayerPropertyNames = (layerId: string | undefined): PropertyNames | undefined => {
  if (!layerId) return;
  return (
    layerPropertyNames.get(layerId) ??
    getTilesetPropertyNames(window.reearth?.layers?.findById?.(layerId)?.computed?.properties)
  );
};

/** Writes each `:` of a property ID as `__`: `bldg:usage` becomes `bldg__usage`. */
export const toDoubleUnderscoreId = (id: string) => id.replaceAll(":", "__");

/** Tells whether `id` is one of `ids`, which are written with `:`, with `:` or with `__`. */
export const isPropertyId = (id: string, ...ids: string[]) =>
  ids.some(candidate => id === candidate || id === toDoubleUnderscoreId(candidate));
