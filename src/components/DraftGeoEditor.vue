<template>
<draft-design-map
  :edit-mode="true"
  class="inline-edit-draft"
/>
<footer class="card-footer card-map-footer">
  <nxt-button
    size="small"
    @click="$emit('cancel')"
  >
    Cancel
  </nxt-button>
  <div class="pull-right flex-horizontal">
    <nxt-button
      title="Restart"
      variant="tertiary"
      icon-only
      icon-name="mdiRefresh"
      :disabled="ddStore.isLoading"
      @click="doClearGeo"
    />
    <nxt-popover placement="top">
      <template #trigger="{ uid, togglePopover }">
        <nxt-button
          :id="uid"
          variant="tertiary"
          icon-only
          icon-name="mdiCogOutline"
          :disabled="ddStore.isLoading"
          @click="togglePopover"
        />
      </template>
      <draft-design-settings />
    </nxt-popover>
    <nxt-button
      size="small"
      :is-loading="ddStore.isLoading"
      @click="doSendToApi"
      :disabled="!ddStore.outlineDrawing || ddStore.isLoading"
    >
      Recalculat{{ ddStore.isLoading ? 'ing' : 'e' }}
    </nxt-button>
    <nxt-button
      size="small"
      @click="doSave"
      :disabled="(!hasGeoChanges && !hasLocationChanges) || ddStore.isLoading || ddStore.gotError"
    >
      Save
    </nxt-button>
  </div>
</footer>
</template>

<script>
import { onBeforeUnmount, ref, watch } from 'vue';
import { DraftDesignMap, useDraftDesignStore, DraftDesignSettings } from '@nxt/components/maps';
import { NxtPopover } from '@nxt/components';
import { supabaseRepo } from '@/repo/supabaseRepo';

export default {
  props: {
    prospect: {
      type: Object,
      required: true,
    },
  },

  emits: [ 'cancel', 'change' ],

  setup(props, ctx) {
    const ddStore = useDraftDesignStore();

    ddStore.gridLocation = props.prospect.location_geom;
    ddStore.outline = props.prospect.outline_geom;
    ddStore.buildings = props.prospect.buildings_geo_flat;
    ddStore.poles = props.prospect.poles_geo_flat;
    ddStore.distributionLines = props.prospect.distribution_geo_flat;
    ddStore.meta = props.prospect.meta_geo_flat;

    ddStore.settings.minimum_building_area = props.prospect.meta_geo_flat.minimum_building_area;
    ddStore.settings.pole_coverage_radius = props.prospect.meta_geo_flat.pole_coverage_radius;

    const hasLocationChanges = ref(false);
    const hasGeoChanges = ref(false);

    const doClearGeo = () => {
      ddStore.clearGeo();
      hasGeoChanges.value = false;
    };

    const doSendToApi = async () => {
      const state = await ddStore.submitOutline();
      if(state === 'success') hasGeoChanges.value = true;
    };

    const doSave = () => {
      const updateObj = {
        ...(hasLocationChanges.value && { location_geom: ddStore.gridLocation }),
        ...(hasGeoChanges.value && {
          outline_geom: ddStore.outline.geometry,
          buildings_geo_flat: ddStore.buildings,
          poles_geo_flat: ddStore.poles,
          distribution_geo_flat: ddStore.distributionLines,
          meta_geo_flat: ddStore.meta,
        }),
      };
      supabaseRepo.client
        .from('pd_site_submissions')
        .update(updateObj)
        .eq('id', props.prospect.id)
        .select().maybeSingle()
        .then(supabaseRepo.handleResponse)
        .then(res => {
          if(import.meta.env.VITE_CONTEXT === 'production') {
            fetch(import.meta.env.VITE_GEO_DRAFT_WEBHOOK_URL, {
              method: 'POST',
              body: JSON.stringify(res),
              headers: { 'Content-Type': 'application/json' },
            }).catch(err => {
              console.error('ERROR SUBMITTING TO MAKE', err);
            });
          }
        })
        .then(() => {
          ctx.emit('change');
        })
      ;
    };

    watch(() => ddStore.gridLocation, () => {
      hasLocationChanges.value = true;
    });

    onBeforeUnmount(() => {
      ddStore.$reset();
    });

    return { ddStore, hasLocationChanges, hasGeoChanges, doClearGeo, doSendToApi, doSave };
  },

  components: { DraftDesignMap, DraftDesignSettings, NxtPopover },
};
</script>

<style lang="scss">
.inline-edit-draft {
  height: 75vh;
}
</style>
