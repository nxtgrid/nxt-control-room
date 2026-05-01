<template>
<dashboard-nav
  title="Organization navigation"
  :nav-items="organizationMenuItems"
  :disabled="!organizationMeta"
/>
</template>

<script>
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useEntityStore } from '@/stores/entity';

import { DashboardNav } from '@nxt/components/dashboard';

export default {
  setup() {
    const { organizationMeta } = storeToRefs(useEntityStore());

    const organizationMenuItems = computed(() => {
      const basePath = `/organization/${ organizationMeta.value?.id }`;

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
      ];
    });

    return { organizationMenuItems, organizationMeta };
  },

  components: { DashboardNav },
};
</script>
