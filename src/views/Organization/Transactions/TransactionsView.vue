<template>
<transactions-table
  ref="transactionsTable"
  :organization_id="organizationId"
  :show-reference="true"
/>
</template>

<script>
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';

import { TransactionsTable } from '@nxt/components/tables';

export default {
  setup() {
    useDashboardUiStore().addBreadCrumbs([ { label: 'Transactions' } ]);
    const route = useRoute();
    const organizationId = parseInt(route.params.organizationId);

    return { organizationId };
  },

  components: { TransactionsTable },
};
</script>
