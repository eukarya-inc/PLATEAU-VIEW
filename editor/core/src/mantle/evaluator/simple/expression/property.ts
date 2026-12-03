import { Feature } from "../../../types";

// Display name -> the ID it was last resolved to. Only a hint: it is checked against the names of
// the feature at hand, so layers that give one name to different IDs do not mix.
const lastIdByName = new Map<string, string>();

/**
 * Returns the ID of the property of `feature` that `ref` refers to: `ref` itself when the feature
 * has a property of that ID, or else the ID of the property whose display name is `ref`.
 */
export function resolvePropertyId(feature: Feature | undefined, ref: string): string | undefined {
  const properties = feature?.properties;
  if (!properties || typeof properties !== "object") return;
  if (ref in properties) return ref;

  const names = feature?.metaData?.propertyNames;
  if (!names) return;
  const hint = lastIdByName.get(ref);
  if (hint !== undefined && names[hint] === ref && hint in properties) return hint;
  for (const id in names) {
    if (names[id] === ref && id in properties) {
      lastIdByName.set(ref, id);
      return id;
    }
  }
  return;
}

/** Returns the value of the property of `feature` that `ref` refers to, as `resolvePropertyId`. */
export function readProperty(feature: Feature | undefined, ref: string): unknown {
  const id = resolvePropertyId(feature, ref);
  return id === undefined ? undefined : feature?.properties[id];
}
