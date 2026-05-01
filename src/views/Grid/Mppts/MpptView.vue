<template>
<section
  v-if="mppt"
  class="card"
>
  <header class="card-header">
    <h2 class="h2">
      MPPT {{ mppt.external_reference }}
    </h2>
    <div v-if="nextPrev">
      ({{ nextPrev.index }})
    </div>
    <div class="pull-right">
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
    v-if="iframeChartUrl"
    :src="iframeChartUrl"
    width="100%"
    height="300"
    frameborder="0"
  ></iframe>
  <footer v-if="nextPrev" class="card-footer">
    <nxt-button
      size="small"
      :to="nextPrev.prev"
    >
      Previous
    </nxt-button>
    <nxt-button
      class="pull-right"
      size="small"
      :to="nextPrev.next"
    >
      Next
    </nxt-button>
  </footer>
</section>
</template>

<script>
import { ref, computed } from 'vue';
import dayjs from 'dayjs';
import { stringify } from 'qs';
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { useAccountStore } from '@nxt/libraries/api-connection';
import { useEntityStore } from '@/stores/entity';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { storeToRefs } from 'pinia';
import { useParamValidityCheck } from '@/composables/useParamValidityCheck';

import { PeriodPickerDialog } from '@nxt/components';

const { VITE_GRAFANA_API_URL } = import.meta.env;

export default {
  setup() {
    const route = useRoute();
    const accountStore = useAccountStore();
    const uiStore = useDashboardUiStore();
    const { gridMeta } = storeToRefs(useEntityStore());
    const paramValityCheck = useParamValidityCheck();
    const { gridId, mpptId } = route.params;
    const range = ref({
      from: null,
      to: null,
    });

    uiStore.addBreadCrumbs([ { label: 'Hardware', path: `/grid/${ gridId }/hardware` } ]);

    const mppt = ref();
    const mppts = ref([]);

    const fetchMpptData = async () => {
      const mpptPromise = supabaseRepo.client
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
        .eq('id', mpptId)
        .maybeSingle()
        .then(supabaseRepo.handleResponse)
        .then(_mppt => {
          paramValityCheck.forMppt({ gridId: _mppt.grid.id });
          mppt.value = _mppt;
        })
      ;

      const mpptsPromise = supabaseRepo.client
        .from('mppts')
        .select('id')
        .eq('grid_id', gridId)
        .is('deleted_at', null)
        .order('external_reference')
        .then(supabaseRepo.handleResponse)
        .then(_mppts => { mppts.value = _mppts.map(({ id }) => id); })
      ;

      await Promise.all([ mpptPromise, mpptsPromise ]);
      uiStore.addBreadCrumbs([ { label: 'MPPT ' + mppt.value.external_reference } ]);
    };

    fetchMpptData();

    accountStore.checkGrafanaToken();

    const iframeChartUrl = computed(() => {
      if(!gridMeta.value?.name ||
        !gridMeta.value?.generation_external_site_id ||
        !mppt.value ||
        !accountStore.grafanaToken
      ) return null;

      const params = {
        theme: 'light',
        from: range.value.from,
        to: range.value.to,
        'var-lat': mppt.value.grid.location_geom?.coordinates[1],
        'var-lon': mppt.value.grid.location_geom?.coordinates[0],
        'var-victron_id': gridMeta.value.generation_external_site_id,
        'var-vrm_instance': mppt.value.external_id,
        'var-pv_install_date': dayjs(mppt.value.installed_at).format('YYYY-MM-DD'),
        'var-pv_power_peak': mppt.value.kw,
        'var-pv_tilt': mppt.value.tilt,
        'var-pv_azimuth': mppt.value.azimuth,
        'var-mppt_name': `${ gridMeta.value.name } ${ mppt.value.external_reference }`,
        'auth_token': accountStore.grafanaToken,
        panelId: 14,
      };

      return VITE_GRAFANA_API_URL + '?' + stringify(params);
    });

    const nextPrev = computed(() => {
      if(mppts.value?.length < 2) return;
      const currentIndex = mppts.value.indexOf(mppt.value.id);
      const numMppts = mppts.value.length;
      const nextIndex = currentIndex < numMppts - 1 ? currentIndex + 1 : 0;
      const prevIndex = currentIndex !== 0 ? currentIndex - 1 : numMppts - 1;
      return {
        next: `/grid/${ gridId }/mppt/${ mppts.value[nextIndex] }/`,
        prev: `/grid/${ gridId }/mppt/${ mppts.value[prevIndex] }/`,
        index: `${ currentIndex + 1 }/${ numMppts }`,
      };
    });

    return { mppt, nextPrev, iframeChartUrl, range };
  },

  components: { PeriodPickerDialog },
};
</script>
