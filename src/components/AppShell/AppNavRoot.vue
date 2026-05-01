<template>
<dashboard-nav
  title="Main navigation"
  :nav-items="menuItems"
/>
</template>

<script>
import { DashboardNav } from '@nxt/components/dashboard';

export default {
  setup() {
    const menuItems = [
      {
        label: 'Grids',
        path: '/grids/',
        icon: 'mdiSolarPowerVariantOutline',
      },
      {
        label: 'Developers',
        path: '/organizations/',
        icon: 'mdiOfficeBuildingOutline',
      },
      {
        label: 'Performance',
        path: '/global-performance/',
        icon: 'mdiChartBar',
      },
      {
        label: 'Tools',
        path: '/tools/',
        icon: 'mdiToolboxOutline',
      },
      {
        label: 'My Organization',
        path: '/my-organization/',
        icon: 'mdiHomeAccount',
      },
      {
        label: 'Site Pipeline',
        path: '/pd-pipeline/',
        icon: 'mdiPipe',
      },
    ];

    return { menuItems };
  },

  components: { DashboardNav },
};
</script>
