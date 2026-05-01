<template>
<div
  v-if="activeEntity"
  class="nav-wrapper"
>
  <transition name="nav-slide-level-1">
    <app-nav-root
      v-if="activeEntity === ENTITIES.ROOT"
      @click="ui.closeMenu"
    />
  </transition>
  <transition name="nav-slide-level-2">
    <app-nav-grid
      v-if="activeEntity === ENTITIES.GRID"
      @click="ui.closeMenu"
    />
  </transition>
  <transition name="nav-slide-level-2">
    <app-nav-organization
      v-if="activeEntity === ENTITIES.ORGANIZATION"
      @click="ui.closeMenu"
    />
  </transition>
</div>
</template>

<script>
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { storeToRefs } from 'pinia';
import { useEntityStore } from '@/stores/entity';
import { ENTITIES } from '@/lib/constants';

import AppNavRoot from './AppNavRoot.vue';
import AppNavGrid from './AppNavGrid.vue';
import AppNavOrganization from './AppNavOrganization.vue';

export default {
  setup() {
    const uiStore = useDashboardUiStore();
    const { activeEntity } = storeToRefs(useEntityStore());
    return {
      ui: uiStore,
      activeEntity,
      ENTITIES,
    };
  },

  components: {
    AppNavRoot,
    AppNavGrid,
    AppNavOrganization,
  },
};
</script>
