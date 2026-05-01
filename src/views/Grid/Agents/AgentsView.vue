<template>
<agents-table :grid_id="gridId" :create-agent-link-fn="createAgentLink" />
</template>

<script>
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard/store/dashboard-ui';

import { AgentsTable } from '@nxt/components/tables';

export default {
  setup() {
    useDashboardUiStore().addBreadCrumbs([ { label: 'Agents' } ]);
    const route = useRoute();
    const gridId = route.params.gridId;
    const createAgentLink = data => `/grid/${ gridId }/agent/${ data.id }/`;

    return { gridId, createAgentLink };
  },

  components: { AgentsTable },
};
</script>
