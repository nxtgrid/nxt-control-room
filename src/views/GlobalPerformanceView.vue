<template>
<div class="grid-3">
  <section class="card grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">
        Financial performance
      </h2>
      <div class="pull-right">
        <period-picker-dialog
          initial="Last 30 days"
          max="today"
          @pick="val => range = val"
        />
      </div>
    </header>
    <iframe
      :src="iframeUrls.financialPerformance"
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

import { PeriodPickerDialog } from '@nxt/components';

const { VITE_GRAFANA_API_URL } = import.meta.env;

export default {
  setup() {
    const accountStore = useAccountStore();
    const range = ref({
      from: null,
      to: null,
    });

    accountStore.checkGrafanaToken();

    const sharedParams = computed(() => ({
      theme: 'light',
      from: range.value.from,
      to: range.value.to,
      'auth_token': accountStore.grafanaToken,
    }));

    const iframeUrls = computed(() => !accountStore.grafanaToken ? {} : {
      financialPerformance: VITE_GRAFANA_API_URL + '?' + stringify({ ...sharedParams.value, panelId: 41 }),
    });

    return { range, iframeUrls };
  },

  components: { PeriodPickerDialog },
};
</script>
