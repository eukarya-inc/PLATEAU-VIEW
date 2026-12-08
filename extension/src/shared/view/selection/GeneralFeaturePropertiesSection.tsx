import { useAtomValue, useSetAtom } from "jotai";
import { uniqBy } from "lodash-es";
import { useMemo, type FC } from "react";

import { useFindLayer, LayerModel } from "../../../prototypes/layers";
import { ParameterList, PropertyParameterItem } from "../../../prototypes/ui-components";
import {
  type SCREEN_SPACE_SELECTION,
  type SelectionGroup,
} from "../../../prototypes/view/states/selection";
import { getLayerPropertyNames } from "../../plateau/attributeConvention";
import {
  ancestorsKey,
  makePropertyForFeatureInspector,
  retrieveAttributes,
} from "../../plateau/featureInspector";
import { GENERAL_FEATURE } from "../../reearth/layers";
import { Feature } from "../../reearth/types/layer";
import { findRootLayerAtom, rootLayersLayersAtom } from "../../states/rootLayer";
import { RootLayerForDataset } from "../../view-layers";

export interface GeneralFeaturePropertiesSectionProps {
  values: (SelectionGroup & {
    type: typeof SCREEN_SPACE_SELECTION;
    subtype: typeof GENERAL_FEATURE;
  })["values"];
  plateauSpecMajorVersion: number;
}

// TODO(reearth): Support CZML description HTML
export const GeneralFeaturePropertiesSection: FC<GeneralFeaturePropertiesSectionProps> = ({
  values,
  plateauSpecMajorVersion,
}) => {
  const findRootLayer = useSetAtom(findRootLayerAtom);
  const rootLayersLayers = useAtomValue(rootLayersLayersAtom);
  const findLayer = useFindLayer();
  const layers = useMemo(() => {
    const layersMap = values.reduce(
      (res, v) => {
        if (!res[v.layerId]) {
          res[v.layerId] = [];
        }
        res[v.layerId].push({ featureId: v.key, properties: v.properties, metaData: v.metaData });
        return res;
      },
      {} as {
        [layerId: string]: { featureId: string; properties: any; metaData?: Feature["metaData"] }[];
      },
    );
    return Object.keys(layersMap).reduce((res, layerId) => {
      const datasetId = values.find(v => v.layerId === layerId)?.datasetId;
      const mapValues = layersMap[layerId];
      const hasProperties = mapValues.every(v => !!v.properties);
      const features = hasProperties
        ? mapValues
        : uniqBy(
            window.reearth?.layers?.findFeaturesByIds?.(
              layerId,
              mapValues.map(v => v.featureId),
            ) ?? [],
            "id",
          );

      const layer = findLayer(rootLayersLayers, l => l.id === datasetId);
      const rootLayer = findRootLayer(datasetId ?? "");

      res.push({ features: features ?? [], rootLayer, layer, layerId });
      return res;
    }, [] as { features: Pick<Feature, "properties" | "metaData">[]; layer?: LayerModel; rootLayer: RootLayerForDataset | undefined; layerId: string }[]);
  }, [values, findLayer, findRootLayer, rootLayersLayers]);

  const featureType = useMemo(() => layers[0].features[0]?.properties["feature_type"], [layers]);
  const ancestorsFeatureType = useMemo(
    () =>
      retrieveAttributes(layers[0].features[0]?.properties)?.[ancestorsKey]?.[0]?.["feature_type"],
    [layers],
  );

  const properties = useMemo(() => {
    // TODO: Replace properties by JSONPath
    return layers.reduce((res, { features, rootLayer, layer, layerId }) => {
      const featureType = features[0]?.properties["feature_type"];
      return res.concat(
        ...makePropertyForFeatureInspector({
          features,
          layer,
          featureInspector: rootLayer?.featureInspector,
          featureType,
          version: plateauSpecMajorVersion,
          propertyNames: getLayerPropertyNames(layerId),
        }),
      );
    }, [] as Feature["properties"][]);
  }, [layers, plateauSpecMajorVersion]);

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
