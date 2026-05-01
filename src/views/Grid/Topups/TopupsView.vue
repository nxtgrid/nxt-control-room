<template>
<topups-table
  :grid_id="gridId"
  :create-meter-link-fn="createMeterLink"
  with-downloads
/>
</template>

<script>
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';

import { TopupsTable } from '@nxt/components/tables';

export default {
  setup() {
    useDashboardUiStore().addBreadCrumbs([ { label: 'Top-ups' } ]);
    const route = useRoute();
    const gridId = route.params.gridId;
    const createMeterLink = data => `/grid/${ gridId }/meter/${ data.meta_receiver_id }`;

    return { gridId, createMeterLink };
  },

  components: { TopupsTable },
};
</script>
