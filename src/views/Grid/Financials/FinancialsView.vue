<template>
<div class="grid-3">
  <section class="card grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">
        Payment actions
      </h2>
    </header>
    <nav class="block-link-list">
      <ul>
        <li>
          <router-link
            :to="`/grid/${ gridId }/financials/connection-fees`"
            class="block-link-list__link"
          >
            <mdi-icon
              name="mdiConnection"
              class="block-link-list__icon"
            />
            Connection fees
            <mdi-icon name="mdiArrowRight" class="block-link-list__arrow"/>
          </router-link>
        </li>
        <li>
          <router-link
            :to="`/grid/${ gridId }/financials/payouts`"
            class="block-link-list__link"
          >
            <mdi-icon
              name="mdiCashMultiple"
              class="block-link-list__icon"
            />
            Payouts
            <mdi-icon name="mdiArrowRight" class="block-link-list__arrow"/>
          </router-link>
        </li>
      </ul>
    </nav>
  </section>
  <section class="card grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">
        Financial Performance
      </h2>
      <div class="pull-right">
        <period-picker-dialog
          initial="Last 90 days"
          max="today"
          @pick="val => range = val"
        />
      </div>
    </header>
    <iframe
      :src="iframeUrls.revenueCost"
      width="100%"
      height="300"
      frameborder="0"
    ></iframe>
  </section>
  <section class="card">
    <iframe
      :src="iframeUrls.topupAmountOrigin"
      width="100%"
      height="300"
      frameborder="0"
    ></iframe>
  </section>
  <section class="card">
    <iframe
      :src="iframeUrls.revenueHpsFs"
      width="100%"
      height="300"
      frameborder="0"
    ></iframe>
  </section>
  <section class="card grid-3__3-columns">
    <iframe
      :src="iframeUrls.issues"
      width="100%"
      height="300"
      frameborder="0"
    ></iframe>
  </section>
  <section class="card grid-3__3-columns">
    <iframe
      :src="iframeUrls.counter"
      width="100%"
      height="300"
      frameborder="0"
    ></iframe>
  </section>
  <section class="card grid-3__3-columns">
    <iframe
      :src="iframeUrls.connection_fees"
      width="100%"
      height="300"
      frameborder="0"
    ></iframe>
  </section>
</div>
</template>

<script>
import { ref, computed } from 'vue';
import { stringify } from 'qs';
import { useAccountStore } from '@nxt/libraries/api-connection';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { useRoute } from 'vue-router';
import { storeToRefs } from 'pinia';
import { useEntityStore } from '@/stores/entity';

import { PeriodPickerDialog } from '@nxt/components';

const { VITE_GRAFANA_API_URL } = import.meta.env;

export default {
  setup() {
    const route = useRoute();
    const accountStore = useAccountStore();
    const { gridMeta } = storeToRefs(useEntityStore());
    const uiStore = useDashboardUiStore();
    const gridId = route.params.gridId;
    const range = ref({
      from: null,
      to: null,
    });

    uiStore.addBreadCrumbs([ { label: 'Financials' } ]);

    accountStore.checkGrafanaToken();

    const sharedParams = computed(() => ({
      theme: 'light',
      from: range.value.from,
      to: range.value.to,
      'var-grid_id': gridId,
      'auth_token': accountStore.grafanaToken,
    }));

    const iframeUrls = computed(() => !accountStore.grafanaToken ? {} : {
      revenueCost: VITE_GRAFANA_API_URL + '?' + stringify({ ...sharedParams.value, panelId: 39 }),
      counter: VITE_GRAFANA_API_URL + '?' + stringify({ ...sharedParams.value, panelId: 6 }),
      issues: VITE_GRAFANA_API_URL + '?' + stringify({ ...sharedParams.value, panelId: 4 }),
      // revenueLosses: VITE_GRAFANA_API_URL + '?' + stringify({ ...sharedParams.value, panelId: 26 }),
      topupAmountOrigin: VITE_GRAFANA_API_URL + '?' + stringify({ ...sharedParams.value, panelId: 35 }),
      revenueHpsFs: VITE_GRAFANA_API_URL + '?' + stringify({ ...sharedParams.value, panelId: 36 }),
      connection_fees: VITE_GRAFANA_API_URL + '?' + stringify({ ...sharedParams.value, panelId: gridMeta.value.uses_dual_meter_setup ? 45 : 46 }),
    });

    return { gridId, range, iframeUrls };
  },

  components: { PeriodPickerDialog },
};
</script>
