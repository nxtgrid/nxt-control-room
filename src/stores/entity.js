import { defineStore } from 'pinia';
import { useGlobalStore } from '@nxt/nxt-vue';
import { inferBaseRoute } from '@/lib/route-helpers';
import { ENTITIES } from '@/lib/constants';
import { supabaseRepo } from '@/repo/supabaseRepo';

export const useEntityStore = defineStore('entity-meta', {
  state: () => ({
    _activeEntity: null,
    _gridMeta: null,
    _organizationMeta: null,
  }),

  getters: {
    activeEntity: state => state._activeEntity,
    gridMeta: state => state._gridMeta,
    organizationMeta: state => state._organizationMeta,
  },

  actions: {
    // async so we can wait for gridMeta to be loaded in the route guard,
    // so we only route when it's available which saves a lot of checking
    // in the places that depend on for example a grid's timezone
    async setActiveEntityByRoute(route) {
      const currentActiveEntity = this.activeEntity;
      const baseRoute = inferBaseRoute(route);
      // Cast IDs to numbers because they are numbers in the grid meta
      const { params } = route;
      const gridId = params.gridId && parseInt(params.gridId);
      const organizationId = params.organizationId && parseInt(params.organizationId);

      // We don't change entities when navigating to
      // the search page or an account page
      if(currentActiveEntity && [ 'search', 'account' ].includes(baseRoute)) return;

      const newActiveEntity =
        baseRoute === 'grid' ? ENTITIES.GRID :
          baseRoute === 'organization' ? ENTITIES.ORGANIZATION :
            ENTITIES.ROOT;

      // Stop fetching entity data if we're not changing anything
      if(newActiveEntity === ENTITIES.GRID && gridId === this._gridMeta?.id) return;
      if(newActiveEntity === ENTITIES.ORGANIZATION && organizationId === this._organizationMeta?.id) return;
      if(newActiveEntity === ENTITIES.ROOT && currentActiveEntity === ENTITIES.ROOT) return;

      this._activeEntity = newActiveEntity;

      // Clear and fetch relevant metadata
      this.setGridMeta(null);
      this.setOrganizationMeta(null);
      try {
        if(this.activeEntity === ENTITIES.GRID) await this.fetchGridMeta(gridId);
        if(this.activeEntity === ENTITIES.ORGANIZATION) await this.fetchOrganizationMeta(organizationId);
      }
      catch(err) {
        this._activeEntity = null;
        throw err;
      }
      this.updateTimezone();
    },

    async fetchGridMeta(id) {
      if(this._gridMeta?.id === id) return;
      await supabaseRepo
        .getGridMeta(id)
        .then(this.setGridMeta)
      ;
    },

    async fetchOrganizationMeta(id) {
      if(this._organizationMeta?.id === id) return;
      await supabaseRepo
        .getOrganizationMeta(id)
        .then(this.setOrganizationMeta)
      ;
    },

    setGridMeta(gridMeta) {
      this._gridMeta = gridMeta;
    },

    setOrganizationMeta(organizationMeta) {
      this._organizationMeta = organizationMeta;
    },

    updateTimezone() {
      let timezone;

      switch(this._activeEntity) {
        case ENTITIES.GRID:
          timezone = this.gridMeta?.timezone;
          break;
        case ENTITIES.ORGANIZATION:
          // Using an organization's first grid, not entirely foolproof
          timezone = this.organizationMeta?.grids?.[0]?.timezone;
          break;
      }
      useGlobalStore().setTimezone(timezone);
    },
  },
});
