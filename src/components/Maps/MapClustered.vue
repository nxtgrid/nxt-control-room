<template>
<div class="map-clustered">
  <mapbox-map
    :center="center"
    :zoom="4"
    :fly-to="flyTo"
    :fly-to-zoom="flyTo ? 19 : undefined"
    :fit-to-bounds="flyTo ? undefined : bounds"
    :add-scale-bar="true"
  >
    <layer-geojson
      v-if="geoLayers.snr_hexbin.visible && signalHexbinGeo"
      name="snrHexbin"
      type="fill"
      :filter="[ '!=', [ 'get', 'avg_snr' ], null ]"
      :paint="{
        'fill-color': [
          'interpolate',
          ['linear'],
          ['get', 'avg_snr'],
          -20, '#d73027', // red
          -10, '#fc8d59', // orange
          0, '#fee08b', // yellow
          10, '#1a9850' // green
        ],
        'fill-opacity': 0.6
      }"
      :geojson="signalHexbinGeo"
      :register-click-fn="registerOnHexClick"
    />
    <layer-geojson
      v-if="geoLayers.energy_cabins.visible && cabinsGeo?.features?.length"
      name="cabins"
      type="circle"
      :paint="{
        'circle-radius': 6,
        'circle-stroke-width': 2,
        'circle-color': 'white',
        'circle-stroke-color': 'black',
      }"
      :label="{
        'text-translate': [ 0, -30 ],
      }"
      :geojson="cabinsGeo"
    />
    <layer-geojson
      v-if="geoLayers.poles.visible && polesGeo?.features?.length"
      name="poles"
      type="circle"
      :paint="{
        'circle-radius': 3,
        'circle-stroke-width': 1,
        'circle-color': 'dodgerblue',
        'circle-stroke-color': 'black',
      }"
      :label="{
        'text-translate': [ 0, 12 ],
        'text-size': 10,
        'minzoom': 16,
      }"
      :geojson="polesGeo"
    />
    <layer-geojson
      v-if="geoLayers.gateways.visible && gatewaysGeo?.features?.length"
      name="gateways"
      type="circle"
      :paint="{
        'circle-radius': 4,
        'circle-stroke-width': 1,
        'circle-color': [
          'case',
          [ '==', [ 'get', 'is_online'], true],
          'limegreen',
          'red',
        ],
        'circle-stroke-color': 'black',
      }"
      :label="{}"
      :geojson="gatewaysGeo"
    />
    <layer-spiderified
      v-if="geoLayers.markers.visible && featuresGeo.features.length"
      :geojson="featuresGeo"
      :marker-type="markerType"
      :format-map="formatMap"
      :generate-link-function="generateLinkFunction"
    />
  </mapbox-map>
  <div class="map-overlay-actions">
    <nxt-popover placement="bottom-start" padding="0">
      <template #trigger="{ uid, isVisible, togglePopover }">
        <nxt-button
          :id="uid"
          title="Layers"
          icon-name="mdiLayersOutline"
          icon-only
          :is-active="isVisible"
          @click="togglePopover"
        />
      </template>
      <template #default>
        <ul class="geo-layers">
          <li
            v-for="({ visible, label }, key) in geoLayers"
            :key="key"
            class="geo-layers__item"
          >
            <button
              @click="toggleLayer(key)"
              class="geo-layers__button"
            >
              {{ label }}
              <mdi-icon class="geo-layers__icon" :name="visible ? 'mdiEyeOutline' : 'mdiEyeOffOutline'" />
            </button>
          </li>
        </ul>
      </template>
    </nxt-popover>
    <slot></slot>
  </div>
</div>
</template>

<script>
import { reactive, computed, watch, shallowRef } from 'vue';
import { LngLatBounds } from 'mapbox-gl';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { MapboxMap } from '@nxt/components/maps';
import { LayerGeojson } from '@nxt/components/maps/layers';
import { LayerSpiderified } from '@nxt/components/maps/layers';
import { NxtPopover } from '@nxt/components';

import { bbox } from '@turf/bbox';
import { hexGrid } from '@turf/hex-grid';
import { pointsWithinPolygon } from '@turf/points-within-polygon';
import { buffer } from '@turf/buffer';

const CENTER_NIGERIA = [
  9.0820,
  8.6753,
];

const toGeoJson = (arr, extraProps = {}) => ({
  type: 'FeatureCollection',
  features: arr
    .map(({ location_geom, latitude, longitude, ...rest }) => ({
      type: 'Feature',
      geometry: location_geom ?? {
        type: 'Point',
        coordinates: [ longitude, latitude ],
      },
      properties: { ...rest, ...extraProps },
    })),
});

const toGeoJson2 = (arr, geomName, extraProps = {}, produceTitleFn) => ({
  type: 'FeatureCollection',
  features: arr.map(({ [geomName]: geometry, ...rest }) => {
    const properties = { ...rest, ...extraProps };
    if(produceTitleFn) properties.title = produceTitleFn(rest);
    return {
      type: 'Feature',
      geometry,
      properties,
    };
  }),
});

export default {
  props: {
    gridId: {
      type: [ Number, String ],
    },
    entries: {
      type: Array,
      required: true,
    },
    generateLinkFunction: {
      type: Function,
    },
    markerType: {
      type: String,
      default: 'meter',
    },
    formatMap: {
      type: Object,
    },
    flyTo: {
      type: [ Array, Object ],
    },
    activeMetaLayers: {
      type: [ Array ],
      default: () => [ 'energy_cabins' ],
    },
  },

  setup(props) {
    const featuresGeo = computed(() => toGeoJson(props.entries));
    const bounds = shallowRef();
    watch(featuresGeo, ({ features }) => {
      if(!features.length) return;
      bounds.value = features.reduce((bounds, { geometry: { coordinates } }) =>
        bounds.extend(coordinates), new LngLatBounds());
    }, { immediate: true });


    /**
     * Meta layers
    **/

    const initialLayers = {
      poles: { visible: false, label: 'Poles' },
      gateways: { visible: false, label: 'Gateways' },
      energy_cabins: { visible: false, label: 'Energy cabin' },
      snr_hexbin: { visible: false, label: 'LoRaWAN SNR' },
      markers: { visible: true, label: 'Markers', noFetch: true },
    };
    props.activeMetaLayers.forEach(layer => {
      initialLayers[layer].visible = true;
    });
    const geoLayers = reactive(initialLayers);

    const polesGeo = shallowRef();
    const cabinsGeo = shallowRef();
    const gatewaysGeo = shallowRef();
    const signalHexbinGeo = shallowRef();

    const HEXAGON_SIDE_LENGTH_METERS = 50;

    const fetchEnergyCabins = () => supabaseRepo.client
      .from('energy_cabins')
      .select('location_geom')
      .eq('grid_id', props.gridId)
      .then(supabaseRepo.handleResponse)
      .then(cabins => {
        cabinsGeo.value = toGeoJson2(cabins, 'location_geom', { title: 'Energy cabin' });
      })
    ;

    const fetchPoles = () => supabaseRepo.client
      .from('poles')
      .select('location_geom, external_reference')
      .eq('grid_id', props.gridId)
      .then(supabaseRepo.handleResponse)
      .then(poles => {
        polesGeo.value = toGeoJson2(poles, 'location_geom', {}, ({ external_reference }) => external_reference);
      })
    ;

    const fetchGateways = () => supabaseRepo.client
      .from('dcus')
      .select('location_geom, external_reference, is_online')
      .eq('grid_id', props.gridId)
      .not('location_geom', 'is', null)
      .then(supabaseRepo.handleResponse)
      .then(gateways => {
        gatewaysGeo.value = toGeoJson2(gateways, 'location_geom', {}, ({ external_reference }) => `Gateway ${ external_reference }`);
      })
    ;

    const fetchMeteringSignalMetrics = () => supabaseRepo.client
      .from('meters')
      .select('connections!inner(customers!inner(grid_id)), connection_metrics, ...poles(location_geom)')
      .match({
        'connections.customers.grid_id': props.gridId,
        'communication_protocol': 'CALIN_LORAWAN',
      })
      .then(supabaseRepo.handleResponse)
      .then(_meters => {
        const _locationWithSnr = _meters
          .map(({ connection_metrics, location_geom }) => {
            if(!location_geom || !connection_metrics?.snr) return null;
            const { snr } = connection_metrics;
            return { snr, location_geom };
          })
          .filter(Boolean)
        ;
        const _geoJson = toGeoJson2(_locationWithSnr, 'location_geom');

        // We add 'padding' to the bounding box so we're sure all meters fall inside a hexagon
        const _buffered = buffer(_geoJson, 2 * HEXAGON_SIDE_LENGTH_METERS, { units: 'meters' });
        const _bbox = bbox(_buffered);

        const _hexGrid = hexGrid(_bbox, HEXAGON_SIDE_LENGTH_METERS, { units: 'meters' });
        _hexGrid.features.forEach(hex => {
          const pointsInHex = pointsWithinPolygon(_geoJson, hex);
          const snrs = pointsInHex.features.map(({ properties }) => properties.snr);
          if (snrs.length) {
            const avgSNR = snrs.reduce((a, b) => a + b, 0) / snrs.length;
            hex.properties.avg_snr = Math.round(avgSNR * 100) / 100;
            hex.properties.count = snrs.length;
          }
          else {
            hex.properties.avg_snr = null;
            hex.properties.count = 0;
          }
        });

        signalHexbinGeo.value = _hexGrid;
      })
    ;

    const registerOnHexClick = ({ mapboxgl, mbMap }) => evt => {
      const props = evt.features[0].properties;
      new mapboxgl.Popup()
        .setLngLat(evt.lngLat)
        .setHTML(`
          <strong>Average SNR:</strong> ${ props.avg_snr }db<br/>
          <strong>Number of meters:</strong> ${ props.count }
        `)
        .addTo(mbMap)
      ;
    };

    // @REFACTOR :: The below can be cleaner if all are using the same key naming
    const fetchLayerConditional = layer => {
      if(layer === 'energy_cabins' && !cabinsGeo.value) fetchEnergyCabins();
      if(layer === 'poles' && !polesGeo.value) fetchPoles();
      if(layer === 'gateways' && !gatewaysGeo.value) fetchGateways();
      if(layer === 'snr_hexbin' && !signalHexbinGeo.value) fetchMeteringSignalMetrics();
    };

    const toggleLayer = layer => {
      const becomeVisible = !geoLayers[layer].visible;
      geoLayers[layer].visible = becomeVisible;
      if(becomeVisible && !geoLayers[layer].noFetch) fetchLayerConditional(layer);
    };

    // Fetch initial
    for (const [ layer, { visible, noFetch } ] of Object.entries(geoLayers)) {
      if(visible && !noFetch) fetchLayerConditional(layer);
    }

    return {
      center: CENTER_NIGERIA,
      featuresGeo,
      bounds,
      geoLayers,
      cabinsGeo,
      polesGeo,
      gatewaysGeo,
      signalHexbinGeo,
      toggleLayer,
      registerOnHexClick,
    };
  },

  components: {
    MapboxMap,
    LayerGeojson,
    LayerSpiderified,
    NxtPopover,
  },
};
</script>

<style lang="scss">
.map-clustered {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: $nxt-color-blue-bright;
}

.map-overlay-actions {
  position: absolute;
  display: flex;
  column-gap: 8px;
  top: 0.5rem;
  left: 8px;
  z-index: $z-raised;
}

.geo-layers {
  list-style: none;
  padding: 0;

  &__item:not(:last-child) {
    border-bottom: thin solid $nxt-color-blue-light;
  }

  &__button {
    cursor: pointer;
    display: flex;
    width: 100%;
    background: 0;
    border: 0;
    padding: 0.5rem 16px;
    line-height: 1;
    align-items: center;
    margin: 0;
    column-gap: 24px;

    @media (hover: hover) {
      &:hover {
        background-color: $nxt-color-background-light;
      }
    }
  }

  &__icon {
    color: $nxt-color-blue-lighter;
    margin-left: auto;
  }
}
</style>
