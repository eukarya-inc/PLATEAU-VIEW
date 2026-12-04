import { useAtomValue, useSetAtom } from "jotai";
import { intersectionBy, uniqBy } from "lodash-es";
import { useMemo, type FC } from "react";

import { useOptionalAtomValue } from "../../../shared/hooks";
import { getLayerPropertyNames } from "../../../shared/plateau/attributeConvention";
import {
  ancestorsKey,
  makePropertyForFeatureInspector,
  retrieveAttributes,
} from "../../../shared/plateau/featureInspector";
import { TILESET_FEATURE } from "../../../shared/reearth/layers";
import { Feature } from "../../../shared/reearth/types/layer";
import { findRootLayerAtom, rootLayersLayersAtom } from "../../../shared/states/rootLayer";
import { BuildingLayerModel, RootLayerForDataset } from "../../../shared/view-layers";
import { LayerModel, useFindLayer } from "../../layers";
import { isNotNullish } from "../../type-helpers";
import { ParameterList, PropertyParameterItem } from "../../ui-components";
import { type SCREEN_SPACE_SELECTION, type SelectionGroup } from "../states/selection";

export interface TileFeaturePropertiesSectionProps {
  values: (SelectionGroup & {
    type: typeof SCREEN_SPACE_SELECTION;
    subtype: typeof TILESET_FEATURE;
  })["values"];
  plateauSpecMajorVersion: number;
}

export const TileFeaturePropertiesSection: FC<TileFeaturePropertiesSectionProps> = ({
  values,
  plateauSpecMajorVersion,
}) => {
  const rootLayersLayers = useAtomValue(rootLayersLayersAtom);
  const findRootLayer = useSetAtom(findRootLayerAtom);
  const findLayer = useFindLayer();

  const layers = useMemo(() => {
    const layersMap = values.reduce((res, v) => {
      if (!res[v.layerId]) {
        res[v.layerId] = [];
      }
      res[v.layerId].push(v.key);
      return res;
    }, {} as { [layerId: string]: string[] });
    return Object.keys(layersMap).reduce((res, layerId) => {
      const datasetId = values.find(v => v.layerId === layerId)?.datasetId;
      const featureIds = layersMap[layerId];
      const fs = uniqBy(
        window.reearth?.layers?.findFeaturesByIds?.(layerId, featureIds) ?? [],
        "id",
      );

      const layer = findLayer(rootLayersLayers, l => l.id === datasetId);
      const rootLayer = findRootLayer(datasetId ?? "");
      return res.concat({ features: fs ?? [], layer, rootLayer, layerId });
    }, [] as { features: Pick<Feature, "properties" | "metaData">[]; layer?: LayerModel; rootLayer?: RootLayerForDataset; layerId: string }[]);
  }, [values, findLayer, findRootLayer, rootLayersLayers]);

  const tilesetLayer = layers[0].layer as BuildingLayerModel | undefined;
  const tilesetProperties = useOptionalAtomValue(tilesetLayer?.propertiesAtom);

  const featureType = useMemo(() => layers[0].features[0]?.properties["feature_type"], [layers]);
  const ancestorsFeatureType = useMemo(
    () =>
      retrieveAttributes(layers[0].features[0]?.properties)?.[ancestorsKey]?.[0]?.["feature_type"],
    [layers],
  );

  const properties = useMemo(() => {
    // TODO: Replace properties by JSONPath
    const properties = layers.reduce((res, { features, layer, rootLayer, layerId }) => {
      const featureType = features[0]?.properties["feature_type"];
      return res.concat(
        ...makePropertyForFeatureInspector({
          features,
          layer,
          featureInspector: rootLayer?.featureInspector,
          builtin: true,
          sortRootPropertyNames: names => {
            const properties = tilesetProperties?.value;
            const propertyKeys = properties?.map(p => p.name) ?? [];
            const restNames = names.filter(n => !propertyKeys?.includes(n));
            const sortedNames = propertyKeys
              .map(p => names.find(n => n === p))
              .filter(isNotNullish);
            return [...sortedNames, ...restNames];
          },
          featureType,
          version: plateauSpecMajorVersion,
          propertyNames: getLayerPropertyNames(layerId),
        }),
      );
    }, [] as Feature["properties"][]);

    return intersectionBy(properties, "name");
  }, [layers, tilesetProperties, plateauSpecMajorVersion]);

  return (
    <ParameterList>
      <PropertyParameterItem
        properties={properties}
        featureType={featureType}
        ancestorsFeatureType={ancestorsFeatureType}
        version={plateauSpecMajorVersion}
      />
    </ParameterList>
  );
};
