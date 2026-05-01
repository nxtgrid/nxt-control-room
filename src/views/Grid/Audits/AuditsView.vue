<template>
<nxt-table
  title="Audits"
  :columns="columns"
  :pg-rest-options="pgRestOptionsAudits"
  :initial-variables="{
    sort: 'created_at',
    order: 'desc',
  }"
  :hidden-filters="{
    grid_id: gridId
  }"
/>
</template>

<script>
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';

import NxtTable from '@nxt/components/table/NxtTable.vue';

export default {
  setup() {
    useDashboardUiStore().addBreadCrumbs([ { label: 'Audits' } ]);
    const route = useRoute();
    const { gridId } = route.params;

    const pgRestOptionsAudits = {
      from: 'audits',
      select: 'id, created_at, message',
      withDeleted: true,
      searchPaths: [ 'message' ],
    };

    const columns = [
      {
        field: 'created_at',
        header: 'Date',
        component: 'DateTime',
      },
      {
        field: 'message',
        header: 'Message',
      },
    ];

    return {
      gridId,
      pgRestOptionsAudits,
      columns,
    };
  },

  components: {
    NxtTable,
  },
};
</script>
