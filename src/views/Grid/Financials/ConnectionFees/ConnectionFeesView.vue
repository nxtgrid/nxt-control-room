<template>
<nxt-table
  title="Connection fees"
  :columns="columns"
  :pg-rest-options="pgRestOptionsFees"
  :initial-variables="{
    sort: 'updated_at',
    order: 'desc',
  }"
  :hidden-filters="{
    historical_grid_id: gridId,
    in: [ 'meta_order_type', [ 'CONNECTION_PAYMENT', 'CONNECTION_REFUND' ] ],
  }"
/>
<!-- meta_order_type: In([ OrderType.CONNECTION_PAYMENT, OrderType.CONNECTION_REFUND ]), -->
</template>

<script>
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';

import NxtTable from '@nxt/components/table/NxtTable.vue';

export default {
  setup() {
    const route = useRoute();
    const { gridId } = route.params;

    useDashboardUiStore().addBreadCrumbs([
      { label: 'Financials', path: `/grid/${ gridId }/financials` },
      { label: 'Connection fees' },
    ]);

    const pgRestOptionsFees = {
      from: 'orders',
      select: `
        id,
        updated_at,
        amount,
        currency,
        order_status,
        meta_sender_id,
        meta_sender_type,
        meta_sender_name,
        meta_sender_name_part_2,
        meta_receiver_id,
        meta_receiver_type,
        meta_receiver_name,
        meta_receiver_name_part_2,
        meta_author_name
      `,
      withDeleted: true,
    };

    const columns = [
      {
        field: 'updated_at',
        header: 'Date',
        component: 'DateTime',
        sortable: true,
      },
      {
        field: 'amount',
        header: 'Amount',
        component: 'SmartOrderAmount',
        negativeIf: data => data.meta_receiver_type === 'CONNECTION',
      },
      {
        field: 'order_status',
        header: 'Status',
        component: 'FormatText',
      },
      {
        field: 'meta_sender_type',
        header: 'Sender',
        component: 'SenderReceiver',
      },
      {
        field: 'meta_receiver_type',
        header: 'Receiver',
        component: 'SenderReceiver',
      },
      {
        field: 'meta_author_name',
        header: 'Author',
      },
    ];

    return {
      columns,
      pgRestOptionsFees,
      gridId,
      isConnectionFee: true,
    };
  },

  components: {
    NxtTable,
  },
};
</script>
