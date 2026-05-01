<template>

<section class="card grid-3__3-columns">
  <header class="card-header">
    <h2 class="h2">
      MPPTs
    </h2>
    <nxt-button
      title="Synchronize MPPT data"
      icon-name="mdiSync"
      icon-only
      @click="syncMppts"
      class="pull-right"
    />
  </header>
</section>
<br/>
<section
  v-for="({ mppt, url }, index) in mpptsWithUrl"
  :key="mppt.id"
  class="card"
  :class="{ 'mt-1': index > 0 }"
>
  <header class="card-header">
    <h2 class="h2">
      MPPT {{ mppt.external_reference }}
    </h2>
    <div
      v-if="index === 0"
      class="pull-right"
    >
      <period-picker-dialog
        :initial="{
          addToNowValue: 2,
          addToNowUnit: 'days',
          subtrValue: 9,
          subtrUnit: 'days',
        }"
        @pick="val => range = val"
      />
    </div>
  </header>
  <iframe
    :src="url"
    width="100%"
    height="300"
    frameborder="0"
  ></iframe>
</section>
</template>

<script>
import { ref, computed } from 'vue';
import dayjs from 'dayjs';
import { stringify } from 'qs';
import { useRoute } from 'vue-router';
import { useAccountStore } from '@nxt/libraries/api-connection';
import { useEntityStore } from '@/stores/entity';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { storeToRefs } from 'pinia';
import { useToast } from 'vue-toastification';
import { restRepo } from '@/repo/restRepo';

import { PeriodPickerDialog } from '@nxt/components';

const { VITE_GRAFANA_API_URL } = import.meta.env;

export default {
  setup() {
    const route = useRoute();
    const uiStore = useDashboardUiStore();
    const accountStore = useAccountStore();
    const { gridMeta } = storeToRefs(useEntityStore());
    const { gridId } = route.params;
    const range = ref({
      from: null,
      to: null,
    });

    uiStore.addBreadCrumbs([
      { label: 'Hardware', path: `/grid/${ gridId }/hardware` },
      { label: 'Mppts' },
    ]);

    const mppts = ref([]);

    supabaseRepo.client
      .from('mppts')
      .select(`
        id,
        external_reference,
        external_id,
        azimuth,
        kw,
        tilt,
        installed_at,
        grid:grids(
          id,
          location_geom
        )
      `)
      .eq('grid_id', gridId)
      .is('deleted_at', null)
      .order('external_reference')
      .then(supabaseRepo.handleResponse)
      .then(_mppts => { mppts.value = _mppts; })
    ;

    const syncMppts = () => {
      const toast = useToast();
      restRepo
        .syncMpptsForGrid(gridId)
        .then(() => {
          toast.success('Started MPPT sync. Please refresh the page in 30 seconds.');
        })
        .catch(err => {
          toast.error(err.message);
        })
      ;
    };

    accountStore.checkGrafanaToken();

    const mpptsWithUrl = computed(() => {
      if(
        !gridMeta.value?.name ||
        !gridMeta.value?.generation_external_site_id ||
        !accountStore.grafanaToken
      ) return [];

      return mppts.value.map(mppt => {
        const params = {
          theme: 'light',
          from: range.value.from,
          to: range.value.to,
          'var-lat': mppt.grid.location_geom?.coordinates[1],
          'var-lon': mppt.grid.location_geom?.coordinates[0],
          'var-victron_id': gridMeta.value.generation_external_site_id,
          'var-vrm_instance': mppt.external_id,
          'var-pv_install_date': dayjs(mppt.installed_at).format('YYYY-MM-DD'),
          'var-pv_power_peak': mppt.kw,
          'var-pv_tilt': mppt.tilt,
          'var-pv_azimuth': mppt.azimuth,
          'var-mppt_name': `${ gridMeta.value.name } ${ mppt.external_reference } ${ mppt.position_vertical }`,
          'auth_token': accountStore.grafanaToken,
          panelId: 14,
        };

        return { mppt, url: VITE_GRAFANA_API_URL + '?' + stringify(params) };
      });
    });

    return { mpptsWithUrl, range, syncMppts };
  },

  components: { PeriodPickerDialog },
};
</script>
