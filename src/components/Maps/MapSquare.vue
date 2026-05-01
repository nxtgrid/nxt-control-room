<template>
<section
  ref="map"
  class="card card--no-padding map-square overflow-hidden"
>
  <mapbox-map
    v-if="renderMap"
    :center="lngLat"
    :zoom="zoom"
    :add-fullscreen-control="true"
  >
    <mapbox-marker-simple :lngLat="lngLat" />
  </mapbox-map>
</section>
</template>

<script>
import { MapboxMap } from '@nxt/components/maps';
import MapboxMarkerSimple from '@nxt/components/maps/markers/MapboxMarkerSimple.vue';

export default {
  props: {
    lngLat: {
      type: Array,
      required: true,
    },
    zoom: {
      type: Number,
      default: 17,
    },
  },

  data: () => ({
    renderMap: false,
  }),

  methods: {
    resizeMap(mql) {
      const $map = this.$refs.map;
      if(mql.matches) {
        const mapHeight = $map.getBoundingClientRect().height;
        $map.style.width = mapHeight + 'px';
      }
      else {
        $map.style.removeProperty('width');
      }
      this.renderMap = true;
    },
  },

  mounted() {
    this.mql = window.matchMedia('(min-width: 1280px)');
    this.mql.addEventListener('change', this.resizeMap);
    this.resizeMap(this.mql);
  },

  unmounted() {
    this.mql.removeEventListener('change', this.resizeMap);
  },

  components: { MapboxMap, MapboxMarkerSimple },
};
</script>

<style lang="scss">
.map-square-layout {
  position: relative;
  margin-bottom: 1rem;

  &__content {
    margin-bottom: 1rem;
  }
}

.map-square {
  height: 200px;
  min-height: 200px;
}

@media(min-width: $macbook-pro) {
  .map-square-layout {
    display: flex;
    column-gap: 16px;

    &__content {
      margin-bottom: 0;
      flex-grow: 1;
    }
  }

  .map-square {
    flex-shrink: 0;
    height: auto;
    align-self: stretch;
  }
}
</style>
