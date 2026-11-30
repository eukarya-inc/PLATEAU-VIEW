/**
 * The display names of properties, and the two spellings of a property ID.
 *
 * A tileset in the current convention spells a property ID without `:`, which is written as `__`,
 * e.g. `bldg__usage`. A flood or landslide risk column and a generic attribute column have a
 * generated ID, e.g. `fld_1_1_2_rank_code` or `gen_3`. A legacy tileset spells the same properties
 * `bldg:usage` and by their Japanese names.
 *
 * The data states the display name of a property whose ID is not its name, e.g. `bldg:usage` for
 * `bldg__usage`: under `name` of the property in the metadata class of a 3D Tiles feature, which
 * the feature carries in `metaData.propertyNames`, under `name` of its `properties` entry in
 * `tileset.json`, or under `fields` of its vector layer in `tilejson.json`.
 *
 * A display name is a label only: a property is read, matched and told apart by its ID, which is
 * never rewritten. The label shown is the dictionary entry of the display name, or else of the ID.
 */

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

/** Registers the display names of a layer that does not carry them in its computed properties. */
export const setLayerPropertyNames = (layerId: string, names: PropertyNames) => {
  layerPropertyNames.set(layerId, names);
};

/**
 * Returns the display names of the properties of a layer: the registered ones, or the ones its
 * `tileset.json` states.
 */
export const getLayerPropertyNames = (layerId: string | undefined): PropertyNames | undefined => {
  if (!layerId) return;
  return (
    layerPropertyNames.get(layerId) ??
    getTilesetPropertyNames(window.reearth?.layers?.findById?.(layerId)?.computed?.properties)
  );
};

/** Returns the spelling in the current convention of a property ID written with `:`. */
export const toPropertyId = (id: string) => id.replaceAll(":", "__");

/** Tells whether `id` is one of `ids`, each written with `:`, in either spelling. */
export const isPropertyId = (id: string, ...ids: string[]) =>
  ids.some(candidate => id === candidate || id === toPropertyId(candidate));
