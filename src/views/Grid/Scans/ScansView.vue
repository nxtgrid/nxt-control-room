<template>
<div class="grid-3 mb-2">
  <meter-task-batcher class="grid-3__2-columns" />
</div>
<nxt-table
  title="Meter scans"
  :columns="columns"
  :pg-rest-options="pgRestOptionsScans"
  :row-link-generator="createLink"
  :initial-variables="{
    sort: 'created_at',
    order: 'desc',
  }"
  :hidden-filters="{
    'directive_batch.grid_id': gridId,
    'is': [ 'directive_batch.fs_command', null ],
  }"
/>
</template>

<script>
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { useRoute } from 'vue-router';

import MeterTaskBatcher from '@/components/MeterTaskBatcher/MeterTaskBatcher.vue';
import NxtTable from '@nxt/components/table/NxtTable.vue';

export default {
  setup() {
    const route = useRoute();

    const gridId = parseInt(route.params.gridId);
    useDashboardUiStore().addBreadCrumbs([ { label: 'Hardware', path: `/grid/${ gridId }/hardware` }, { label: 'Meter scans' } ]);

    const createLink = data => `/grid/${ gridId }/scan/${ data.id }/`;

    const pgRestOptionsScans = {
      from: 'directive_batch_executions',
      select: `
        id,
        created_at,
        successful_count,
        processed_count,
        total_count,
        directive_batch:directive_batch_id!inner(
          task_type,
          author:accounts(
            full_name
          )
        )
      `,
      withDeleted: true,
    };

    const columns = [
      {
        field: 'created_at',
        header: 'Created at',
        component: 'DateTime',
        sortable: true,
      },
      {
        field: 'directive_batch.task_type',
        header: 'Command',
        component: 'FormatText',
      },
      {
        field: 'successful_count',
        header: 'Successful delivery',
        component: 'DeliveryPercentage',
        sortable: true,
      },
      {
        field: 'directive_batch.author.full_name',
        header: 'Author',
        sortable: false,
      },
    ];

    return {
      columns,
      gridId,
      pgRestOptionsScans,
      createLink,
    };
  },

  components: {
    MeterTaskBatcher,
    NxtTable,
  },
};
</script>
