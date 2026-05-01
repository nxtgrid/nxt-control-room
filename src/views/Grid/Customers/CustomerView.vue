<template>
<template v-if="isLoadingCustomer">
  <div
    v-for="n in 3"
    :key="n"
    class="scc scc-card mt-1"
  ></div>
</template>
<template v-else>
  <section class="card">
    <header class="card-header">
      <h2 class="mb-1">
        {{ customer.account.full_name }}
      </h2>
      <nxt-button
        title="Edit customer"
        class="pull-right"
        icon-name="mdiAccountEditOutline"
        icon-only
        @click="openEditModal"
      />
    </header>
    <dl class="details-list details-list--large">
      <dt>Phone</dt>
      <dd>
        <a
          v-if="customer.account.phone"
          class="link-inline"
          :href="`tel:${ customer.account.phone }`"
        >
          {{ formatPhone(customer.account.phone) }}
        </a>
        <span v-else>'-'</span>
      </dd>
      <dt>Location</dt>
      <dd>
        <lat-long :lat="customer.latitude" :long="customer.longitude" />
      </dd>
      <template v-if="customer.wallet">
        <dt>Balance</dt>
        <dd>
          ₦ {{ customer.wallet.balance }}
        </dd>
      </template>
    </dl>
    <footer v-if="isAsaba && customer.wallet" class="card-footer">
      <nxt-button
        size="small"
        icon-name="mdiCurrencyUsd"
        @click="openTopUpModal"
      >
        Top-up customer wallet
      </nxt-button>
    </footer>
  </section>

  <section class="card card--with-table mt-1">
    <header class="card-header">
      <h2 class="h2">Meters</h2>
    </header>
    <nxt-table
      provider="raw-data"
      :data-entries="meters"
      :columns="metersColumns"
      :row-link-generator="createMeterLink"
      variant="in-card"
      :pagination="false"
      :disable-row-if="disableRowBasedOnHardwareImport"
    />
  </section>

  <section class="card card--with-table mt-1">
    <header class="card-header">
      <h2 class="h2">Connection</h2>
    </header>
    <nxt-table
      provider="raw-data"
      :data-entries="customer.connection ? [ customer.connection ] : []"
      :columns="connectionColumns"
      :row-link-generator="createConnectionLink"
      variant="in-card"
      :pagination="false"
    />
  </section>
</template>

<div v-if="isLoadingCustomer || isLoadingNotes" class="scc scc-card mt-1"></div>
<section v-else class="card card--with-table mt-1">
  <header class="card-header">
    <h2 class="h2">Notes</h2>
  </header>
  <note-form
    :customer-id="customer.id"
    :on-success="fetchNotes"
  />
  <nxt-table
    provider="raw-data"
    :data-entries="notes"
    :columns="notesColumns"
    :on-edit-click="doEditNote"
    variant="in-card"
    :pagination="false"
  ></nxt-table>
</section>
</template>

<script>
import { sort } from 'ramda';
import { computed, onBeforeUnmount, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useNxtModal } from '@nxt/components/NxtModal';
import { useAccountStore, useRealtime } from '@nxt/libraries/api-connection';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { useEntityStore } from '@/stores/entity';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { disableRowBasedOnHardwareImport } from '@/lib/interaction-helpers';
import { formatPhone } from '@nxt/libraries/phone-helpers';

import { NxtTable, NoteForm, LatLong } from '@nxt/components';
import { AddOrEditCustomerModal, TopUpModal } from '@nxt/components/modals';

export default {
  setup() {
    const route = useRoute();
    const router = useRouter();
    const accountStore = useAccountStore();
    const uiStore = useDashboardUiStore();
    const nxtModal = useNxtModal();
    const isDualMeterGrid = useEntityStore().gridMeta.uses_dual_meter_setup;

    const { gridId, customerId } = route.params;
    uiStore.addBreadCrumbs([ { label: 'Customers', path: `/grid/${ gridId }/customers/` } ]);

    // @TEMPORARY :: Asaba feature flag
    const isAsaba = gridId === '50';

    const customer = ref();
    const isLoadingCustomer = ref(true);
    const meters = computed(() => {
      const meters = customer.value?.connection?.meters;
      if(!meters) return [];
      if(meters.length === 1) return meters;
      return sort(({ meter_type }) => meter_type === 'HPS' ? -1 : 1, meters);
    });

    const fetchCustomer = () => supabaseRepo
      .getCustomer(customerId)
      .then(({ connections, ...rest }) => {
        customer.value = { ...rest, connection: connections?.[0] }; // We have only one connection per customer
        isLoadingCustomer.value = false;
        const label = customer.value.account.full_name;
        uiStore.addBreadCrumbs([ {
          label,
          refreshKey: 'customer.account.full_name',
        } ]);
        uiStore.setPageTitle(`Customer ${ label }`);
      })
    ;

    fetchCustomer();

    const metersColumns = [
      {
        field: 'external_reference',
        header: 'Meter number',
      },
      {
        field: 'balance',
        header: 'Balance',
        component: 'AmountWithCurrency',
      },
      isDualMeterGrid && {
        field: 'meter_type',
        header: 'Meter type',
        component: 'FormatText',
      },
    ].filter(Boolean);

    const connectionColumns = [
      {
        field: 'id',
        header: 'ID',
      },
      {
        field: 'paid',
        header: 'Paid',
        component: 'AmountWithCurrency',
      },
      {
        field: 'requested_meters',
        header: 'Connection fee',
        component: 'ComputedFee',
      },
    ];

    const createMeterLink = data => `/grid/${ gridId }/meter/${ data.id }/`;
    const createConnectionLink = data => `/grid/${ gridId }/customer/${ customerId }/connection/${ data.id }`;


    /**
     * Interactivity
     */

    const openEditModal = () => {
      nxtModal.open(AddOrEditCustomerModal, {
        props: {
          header: 'Edit customer',
        },
        data: {
          customer: {
            id: customer.value.id,
            full_name: customer.value.account.full_name,
            phone: customer.value.account.phone,
            email: customer.value.account.email,
            latitude: customer.value.latitude,
            longitude: customer.value.longitude,
            is_hidden_from_reporting: customer.value.is_hidden_from_reporting,
          },
          canDelete: !customer.value.connection?.meters?.length,
        },
        onDone: ({ redirect }) => {
          if(redirect) router.push(`/grid/${ gridId }/customers`);
          else fetchCustomer();
        },
      });
    };

    const openTopUpModal = () => {
      nxtModal.open(TopUpModal, {
        props: {
          header: `Top up ${ customer.value.account.full_name }'s wallet`,
        },
        data: {
          receiver: {
            type: 'customer',
            name: customer.value.account.full_name,
            walletId: customer.value.wallet.id,
          },
        },
      });
    };


    /**
     * Notes
    **/

    const isLoadingNotes = ref(true);
    const notes = ref([]);
    const fetchNotes = () => supabaseRepo.client
      .from('notes')
      .select(`
        id,
        created_at,
        message,
        author:accounts(
          full_name,
          member:members(
            id
          )
        ),
        connection:connections(
          id
        ),
        meter:meters(
          external_reference
        )
      `)
      .eq('customer_id', customerId)
      .limit(3)
      .then(supabaseRepo.handleResponse)
      .then(_notes => {
        notes.value = _notes;
        isLoadingNotes.value = false;
      })
    ;

    fetchNotes();

    const notesColumns = [
      {
        field: 'created_at',
        header: 'Date',
        component: 'DateTime',
      },
      {
        field: 'author.full_name',
        header: 'Author',
      },
      {
        field: 'message',
        header: 'Message',
        component: 'Note',
      },
      {
        hasEdit: true,
        allowEdit: data => data.author?.member?.id === accountStore.myProfile.member.id,
        editIcon: 'mdiTextBoxEditOutline',
      },
    ];

    const doEditNote = ({ id, message }) => {
      const newMessage = prompt('Update note', message);
      if(newMessage && newMessage !== message) {
        supabaseRepo.client
          .from('notes')
          .update({ message: newMessage })
          .eq('id', id)
          .then(supabaseRepo.handleResponse)
          .then(fetchNotes)
        ;
      }
    };


    /**
     * Realtime
    **/

    const channelUnsubscribe = useRealtime().addChannel(sbClient => {
      const channel = sbClient.channel('ayrton_customer');
      channel.on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'customers',
        filter: `id=eq.${ customerId }`,
      }, fetchCustomer);

      return channel;
    });

    onBeforeUnmount(channelUnsubscribe);

    return {
      customer,
      isLoadingCustomer,
      formatPhone,
      openEditModal,
      openTopUpModal,
      meters,
      metersColumns,
      createMeterLink,
      disableRowBasedOnHardwareImport,
      connectionColumns,
      createConnectionLink,
      notes,
      isLoadingNotes,
      fetchNotes,
      notesColumns,
      doEditNote,

      isAsaba,
    };
  },

  components: { NxtTable, NoteForm, LatLong },
};
</script>
