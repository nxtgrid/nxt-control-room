<template>
<nxt-table
  title="Payouts"
  ref="payoutsTable"
  :columns="columns"
  :pg-rest-options="pgRestOptionsPayouts"
  :do-polling="doPolling"
  :row-link-generator="createLink"
  :initial-variables="{
    sort: 'created_at',
    order: 'desc',
  }"
  :hidden-filters="{
    grid_id: gridId
  }"
>
  <template v-slot:header>
    <nxt-button
      class="pull-right"
      title="Generate payout"
      icon-name="mdiCashSync"
      icon-only
      @click="openGeneratePayoutModal"
    />
  </template>
</nxt-table>
</template>

<script>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { useNxtModal } from '@nxt/components/NxtModal';
import { useDashboardUiStore } from '@nxt/components/dashboard';

import NxtTable from '@nxt/components/table/NxtTable.vue';
import GeneratePayoutModal from '@/components/Modals/GeneratePayoutModal/GeneratePayoutModal.vue';

export default {
  setup() {
    const route = useRoute();
    const nxtModal = useNxtModal();
    const payoutsTable = ref();
    const { gridId } = route.params;

    useDashboardUiStore().addBreadCrumbs([
      { label: 'Financials', path: `/grid/${ gridId }/financials` },
      { label: 'Payouts' },
    ]);

    const createLink = ({ id }) => `/grid/${ gridId }/financials/payouts/${ id }`;

    const pgRestOptionsPayouts = {
      from: 'payouts',
      select: `
        id,
        created_at,
        started_at,
        ended_at,
        proposed_amount,
        payout_status,
        draft_link
      `,
      withDeleted: true,
    };

    const columns = [
      {
        field: 'id',
        header: 'ID',
      },
      {
        field: 'created_at',
        header: 'Created at',
        component: 'DateTime',
        sortable: true,
      },
      {
        field: 'started_at',
        header: 'Start',
        component: 'DateTime',
      },
      {
        field: 'ended_at',
        header: 'End',
        component: 'DateTime',
      },
      {
        field: 'proposed_amount',
        header: 'Proposed amount',
        component: 'AmountWithCurrency',
      },
      {
        field: 'payout_status',
        header: 'Status',
        component: 'FormatText',
      },
      {
        field: 'draft_link',
        header: 'Draft',
        component: 'ExternalLink',
        linkType: 'PAYOUT',
      },
    ];

    const openGeneratePayoutModal = () => {
      nxtModal.open(GeneratePayoutModal, {
        props: {
          header: 'Generate payout for period',
        },
        data: {
          grid_id: parseInt(gridId),
        },
        onDone: () => {
          payoutsTable.value.refresh({ withPolling: true });
        },
      });
    };

    const doPolling = {
      while: payouts =>
        payouts.value.some(({ draft_link }) => !draft_link),
      interval: 5000,
    };

    return {
      payoutsTable,
      pgRestOptionsPayouts,
      columns,
      gridId,
      openGeneratePayoutModal,
      doPolling,
      createLink,
    };
  },

  components: {
    NxtTable,
  },
};
</script>
