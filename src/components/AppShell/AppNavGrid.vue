<template>
<dashboard-nav
  title="Grid navigation"
  :nav-items="gridMenuItems"
  :grid-meta="gridMeta"
  :disabled="!gridMeta"
  with-local-info
/>
</template>

<script>
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useEntityStore } from '@/stores/entity';

import { DashboardNav } from '@nxt/components/dashboard';

export default {
  setup() {
    const { gridMeta } = storeToRefs(useEntityStore());

    const gridMenuItems = computed(() => {
      const basePath = `/grid/${ gridMeta.value?.id }`;

      return [
        {
          label: 'Back',
          path: '/grids/',
          icon: 'mdiArrowLeft',
        },
        {
          label: 'Dashboard',
          path: basePath + '/dashboard/',
          icon: 'mdiMonitorDashboard',
        },
        {
          label: 'Meters',
          path: basePath + '/meters/',
          icon: 'mdiMeterElectricOutline',
        },
        {
          label: 'Issues',
          path: basePath + '/issues/',
          icon: 'mdiAlertCircleOutline',
        },
        {
          label: 'Financials',
          path: basePath + '/financials/',
          icon: 'mdiFinance',
        },
        {
          label: 'Customers',
          path: basePath + '/customers/',
          icon: 'mdiAccountGroupOutline',
        },
        {
          label: 'Walkaround',
          path: basePath + '/walkaround/',
          icon: 'mdiMapMarkerPath',
        },
        {
          label: 'Agents',
          path: basePath + '/agents/',
          icon: 'mdiHumanGreetingProximity',
        },
        {
          label: 'Full Service Control',
          path: basePath + '/full-service-control/',
          icon: 'mdiSunClockOutline',
        },
        {
          label: 'Top-ups',
          path: basePath + '/top-ups/',
          icon: 'mdiCurrencyUsd',
        },
        {
          label: 'Hardware',
          path: basePath + '/hardware/',
          icon: 'mdiCogOutline',
        },
        {
          label: 'Audits',
          path: basePath + '/audits/',
          icon: 'mdiCheckbook',
        },
        {
          label: 'Info',
          path: basePath + '/info/',
          icon: 'mdiInformationOutline',
        },
      ];
    });

    return { gridMenuItems, gridMeta };
  },

  components: { DashboardNav },
};
</script>
