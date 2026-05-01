<template>
<template v-if="connection">
  <div class="grid-3">
    <section class="card grid-3__3-columns">
      <header class="card-header">
        <h2>
          Connection
        </h2>
        <div class="card-header__actions">
          <nxt-button
            title="Edit connection"
            icon-name="mdiTextBoxEditOutline"
            icon-only
            @click="openEditModal"
          />
        </div>
      </header>

      <div class="connection-sbs">
        <div>
          <p>
            Connection fee: ₦ {{ connectionFeeTotal }}
          </p>
          <p class="mt-1">
            Paid so far: ₦ {{ connection.paid }}
          </p>
          <template v-if="isDualMeterGrid">
            <p class="mt-1">
              Number of meters requested: {{ connection.requested_meters.length }}
            </p>
            <p class="mt-1">
              Number of meters installed: {{ connection.meters.length }}
            </p>
          </template>
          <p v-else class="mt-1">
            Meter was installed: {{ connection.meters.length > 1 ? 'Yes' : 'No' }}
          </p>
          <p class="mt-1">
            Number of women and girls provided to: {{ connection.women_impacted }}
          </p>
          <p class="mt-1">
            Public: {{ connection.is_public ? 'Yes' : 'No' }}
          </p>
          <p class="mt-1">
            Residential: {{ connection.is_residential ? 'Yes' : 'No' }}
          </p>
          <p class="mt-1">
            Commercial: {{ connection.is_commercial ? 'Yes' : 'No' }}
          </p>
        </div>

        <requested-meters
          :connection-id="connection.id"
          :meters="connection.requested_meters"
          :default-fees="connection.customer.grid"
          @refresh="fetchConnection"
        />
      </div>

      <footer
        v-if="connectionFeePaymentStillOpen > 0 || connectionIsEmpty && connection.paid > 0"
        class="card-footer"
      >
        <nxt-button
          v-if="connectionFeePaymentStillOpen > 0"
          size="small"
          icon-name="mdiCurrencyUsd"
          @click="openPayConnectionFeeModal"
        >
          Pay connection fee
        </nxt-button>
        <!-- We only want to show the reverse button if a connection does not have any meters installed -->
        <nxt-button
          v-if="connectionIsEmpty && connection.paid > 0"
          size="small"
          icon-name="mdiChevronDoubleLeft"
          @click="openReverseConnectionFeeModal"
        >
          Reverse connection payment
        </nxt-button>
      </footer>
    </section>

    <section class="card card--with-table grid-3__3-columns">
      <header class="card-header">
        <h2 class="h2">Payments</h2>
      </header>
      <nxt-table
        provider="raw-data"
        :data-entries="connectionFeePayments"
        :columns="paymentsColumns"
        :pagination="false"
        variant="in-card"
      />
    </section>
  </div>
</template>
</template>

<script>
import { ref, computed, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useNxtModal } from '@nxt/components/NxtModal';
import { useEntityStore } from '@/stores/entity';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useRealtime } from '@nxt/libraries/api-connection';

import EditConnectionModal from '@/components/Modals/EditConnectionModal/EditConnectionModal.vue';
import { TopUpModal, ReverseConnectionFeeModal } from '@nxt/components/modals';

import RequestedMeters from '@/components/RequestedMeters/RequestedMeters.vue';
import { NxtTable } from '@nxt/components';

export default {
  setup() {
    const route = useRoute();
    const router = useRouter();
    const uiStore = useDashboardUiStore();
    const nxtModal = useNxtModal();
    const isDualMeterGrid = useEntityStore().gridMeta.uses_dual_meter_setup;

    const { gridId, connectionId, customerId } = route.params;
    uiStore.addBreadCrumbs([ { label: 'Customers', path: `/grid/${ gridId }/customers` } ]);

    const connection = ref();
    const connectionFeeTotal = computed(() => connection.value.requested_meters
      .reduce((total, { fee }) => total + fee, 0));
    const connectionIsEmpty = computed(() => connection.value.meters?.length < 1);
    const connectionFeePaymentStillOpen = computed(() => connectionFeeTotal.value - connection.value.paid);

    const fetchConnection = () => supabaseRepo.client
      .from('connections')
      .select(`
        id,
        paid,
        currency,
        women_impacted,
        is_public,
        is_commercial,
        is_residential,
        wallet:wallets(
          id
        ),
        customer:customers(
          id,
          account:accounts(
            full_name
          ),
          grid:grids(
            id,
            default_hps_connection_fee,
            default_fs_1_phase_connection_fee,
            default_fs_3_phase_connection_fee,
            is_three_phase_supported,
            organization:organizations(
              id,
              name,
              wallet:wallets!organization_id(
                id
              )
            )
          )
        ),
        meters(
          id,
          meter_type
        ),
        requested_meters:connection_requested_meters(
          id,
          meter_type,
          meter_phase,
          fee
        )
      `)
      .eq('id', connectionId)
      .is('deleted_at', null)
      .is('meters.deleted_at', null)
      .is('requested_meters.deleted_at', null)
      .maybeSingle()
      .then(supabaseRepo.handleResponse)
      .then(_connection => { connection.value = _connection; })
    ;

    fetchConnection().then(() => {
      const label = connection.value.customer.account.full_name;
      uiStore.addBreadCrumbs([ { label, path: `/grid/${ gridId }/customer/${ customerId }` }, { label: 'Connection' } ]);
      uiStore.setPageTitle(`${ label } connection`);
    });


    /**
     * Interaction
    **/

    const openEditModal = () => {
      nxtModal.open(EditConnectionModal, {
        props: {
          header: 'Edit connection details',
        },
        data: { connection },
        onDone: ({ redirect }) => {
          if(redirect) router.push(`/grid/${ gridId }/customer/${ customerId }`);
          else fetchConnection();
        },
      });
    };

    const openPayConnectionFeeModal = () => {
      nxtModal.open(TopUpModal, {
        props: {
          header: `Pay ${ connection.value.customer.account.full_name }'s connection fee`,
          saveButtonText: 'Pay',
          amountStep: 'any',
        },
        data: {
          receiver: {
            type: 'connection',
            name: connection.value.customer.account.full_name,
            walletId: connection.value.wallet.id,
          },
          presetAmount: connectionFeePaymentStillOpen,
        },
      });
    };

    const openReverseConnectionFeeModal = () => {
      nxtModal.open(ReverseConnectionFeeModal, {
        props: {
          header: `Return ${ connection.value.paid } ${ connection.value.currency } to ${ connection.value.customer.grid.organization.name }'s wallet`,
        },
        data: {
          sender_wallet_id: connection.value.wallet.id,
          receiver_wallet_id: connection.value.customer.grid.organization.wallet.id,
          amount: connection.value.paid,
          currency: connection.value.currency,
        },
      });
    };


    /**
     * Connection Fee Payments
    **/

    const connectionFeePayments = ref([]);
    const fetchPayments = () => supabaseRepo.client
      .from('orders')
      .select(`
        id,
        updated_at,
        amount,
        currency,
        order_status,
        meta_author_id,
        meta_author_name,
        meta_sender_id,
        meta_sender_name,
        meta_sender_type,
        meta_sender_name_part_2
      `)
      .or(`meta_sender_id.eq.${ connectionId }, meta_receiver_id.eq.${ connectionId }`)
      .in('meta_order_type', [ 'CONNECTION_PAYMENT', 'CONNECTION_REFUND' ])
      .order('updated_at', { ascending: false })
      .then(supabaseRepo.handleResponse)
      .then(orders => { connectionFeePayments.value = orders; })
    ;
    fetchPayments();

    const paymentsColumns = [
      {
        field: 'updated_at',
        header: 'Date',
        component: 'DateTime',
      },
      {
        field: 'amount',
        header: 'Amount',
        component: 'SmartOrderAmount',
        negativeIf: data => data.meta_sender_type === 'CONNECTION',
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
        field: 'meta_author_name',
        header: 'Author',
      },
    ];


    /**
     * Realtime
    **/

    const channelUnsubscribe = useRealtime().addChannel(sbClient => {
      const channel = sbClient.channel('ayrton_connection');

      channel.on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `meta_receiver_id=eq.${ connectionId }`,
      }, () => {
        fetchConnection();
        fetchPayments();
      });

      channel.on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `meta_sender_id=eq.${ connectionId }`,
      }, () => {
        fetchConnection();
        fetchPayments();
      });

      return channel;
    });

    onBeforeUnmount(channelUnsubscribe);

    return {
      connection,
      connectionFeeTotal,
      connectionIsEmpty,
      connectionFeePaymentStillOpen,
      fetchConnection,
      openEditModal,
      openPayConnectionFeeModal,
      openReverseConnectionFeeModal,
      isDualMeterGrid,
      connectionFeePayments,
      paymentsColumns,
    };
  },

  components: { RequestedMeters, NxtTable },
};
</script>

<style lang="scss">
.connection-sbs {
  @media(min-width: $macbook-air) {
    display: flex;
    column-gap: 32px;

    > div:first-child {
      flex-shrink: 0;
    }

    > div:last-child {
      flex-grow: 1;
    }
  }
}
</style>
