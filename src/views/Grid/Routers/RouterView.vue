<template>
<section
  v-if="nxtRouter"
  class="card mt-1"
>
  <header class="card-header">
    <h1 class="h2" >
      Router {{ nxtRouter.external_reference }}
    </h1>
    <div class="pull-right">
      <period-picker-dialog
        initial="Last 90 days"
        max="today"
        @pick="val => range = val"
      />
    </div>
  </header>
  <iframe
    v-if="routerConnectivityUrl"
    :src="routerConnectivityUrl"
    width="100%"
    height="300"
    frameborder="0"
  ></iframe>
</section>
</template>

<script>
import { ref, computed } from 'vue';
import { stringify } from 'qs';
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { useAccountStore } from '@nxt/libraries/api-connection';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useParamValidityCheck } from '@/composables/useParamValidityCheck';

import { PeriodPickerDialog } from '@nxt/components';

const { VITE_GRAFANA_API_URL } = import.meta.env;

export default {
  setup() {
    const route = useRoute();
    const accountStore = useAccountStore();
    const uiStore = useDashboardUiStore();
    const paramValityCheck = useParamValidityCheck();

    const { gridId, routerId } = route.params;
    uiStore.addBreadCrumbs([ { label: 'Hardware', path: `/grid/${ gridId }/hardware` } ]);

    const nxtRouter = ref();

    const range = ref({
      from: null,
      to: null,
    });

    accountStore.checkGrafanaToken();

    const routerConnectivityUrl = computed(() => {
      if(!accountStore.grafanaToken) return null;
      const params = {
        theme: 'light',
        from: range.value.from,
        to: range.value.to,
        'var-router_id': routerId,
        'auth_token': accountStore.grafanaToken,
        panelId: 40,
      };

      return VITE_GRAFANA_API_URL + '?' + stringify(params);
    });

    supabaseRepo.client
      .from('routers')
      .select('id, external_reference, grid_id')
      .eq('id', routerId)
      .is('deleted_at', null)
      .maybeSingle()
      .then(supabaseRepo.handleResponse)
      .then(router => {
        paramValityCheck.forRouter({ gridId: router.grid_id });
        nxtRouter.value = router;
        uiStore.addBreadCrumbs([ { label: 'Router ' + router.external_reference } ]);
      })
      .catch(err => {
        console.error('Error fetching router data:', err.message);
      })
    ;

    return { nxtRouter, routerConnectivityUrl, range };
  },

  components: { PeriodPickerDialog },
};
</script>
