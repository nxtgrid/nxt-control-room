<template>
<nxt-table
  v-if="activeView === 'table'"
  ref="customersTable"
  title="Customers"
  :columns="columns"
  :pg-rest-options="pgRestOptionsCustomers"
  :row-link-generator="createLink"
  :initial-variables="{
    sort: 'full_name',
    order: 'asc',
  }"
  :hidden-filters="{
    grid_id: gridId
  }"
>
  <template #header="{ doDownload }">
    <nxt-button
      title="View on map"
      icon-name="mdiEarth"
      icon-only
      @click="activeView = 'map'"
    />
    <!-- <nxt-button
      title="Add a customer"
      icon-name="mdiAccountPlusOutline"
      icon-only
      @click="openCreateCustomerModal"
    /> -->
    <nxt-button
      title="Download list of customers"
      icon-name="mdiDownload"
      icon-only
      @click="doDownload()"
    />
  </template>
</nxt-table>
<map-clustered
  v-if="activeView === 'map'"
  :grid-id="gridId"
  :entries="mapEntries"
  :generate-link-function="createLink"
  marker-type="customer"
  :format-map="ISSUES_MAP"
>
  <nxt-button
    title="View in table"
    icon-name="mdiListBoxOutline"
    icon-only
    @click="activeView = 'table'"
  />
</map-clustered>
</template>

<script>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { ISSUES_MAP } from '@nxt/libraries/format-maps';
import { SUPABASE_QUERY_LIMIT } from '@nxt/libraries/constants';

import NxtTable from '@nxt/components/table/NxtTable.vue';
import MapClustered from '@/components/Maps/MapClustered.vue';
import { supabaseRepo } from '@/repo/supabaseRepo';

export default {
  setup() {
    useDashboardUiStore().addBreadCrumbs([ { label: 'Customers' } ]);
    const route = useRoute();
    const customersTable = ref();

    const gridId = parseInt(route.params.gridId);
    const createLink = data => `/grid/${ gridId }/customer/${ data.id }/`;

    const pgRestOptionsCustomers = {
      from: 'customers_with_account',
      select: `
        id,
        full_name,
        phone,
        total_connection_paid,
        total_connection_fee,
        is_hidden_from_reporting,
        longitude,
        latitude
      `,
      searchPaths: [ 'full_name' ],
      download: {
        fileName: 'Customers',
        select: `
          Name:full_name,
          Phone:phone,
          Fees Paid:total_connection_paid,
          Total Connection Fees: total_connection_fee,
          Hidden From Reporting: is_hidden_from_reporting
        `,
      },
    };

    const columns = [
      {
        field: 'full_name',
        header: 'Name',
        sortable: true,
        createLink,
      },
      {
        field: 'phone',
        component: 'PhoneNumber',
        header: 'Phone',
      },
      {
        field: 'total_connection_paid',
        header: 'Fees Paid',
        component: 'FeesPaid',
        filterOptions: {
          type: 'select',
          placeholder: 'Has fully paid fees',
          options: [
            {
              value: true,
              label: 'Yes',
            },
            {
              value: false,
              label: 'No',
            },
          ],
          field: 'has_fully_paid_connection_fees',
        },
      },
      {
        field: 'total_connection_fee',
        header: 'Total Connection Fees',
        component: 'AmountWithCurrency',
        filterOptions: {
          type: 'number',
          placeholder: 'Amount',
          field: 'total_connection_fee',
        },
        sortable: true,
      },
      {
        field: 'is_hidden_from_reporting',
        component: 'Icons',
      },
    ];


    /**
     * Map
    **/

    const mapEntries = ref([]);

    const fetchMapEntries = () => supabaseRepo.client
      .from(pgRestOptionsCustomers.from)
      .select(pgRestOptionsCustomers.select)
      .eq('grid_id', gridId)
      .limit(SUPABASE_QUERY_LIMIT)
      .then(supabaseRepo.handleResponse)
      .then(entries => { mapEntries.value = entries; })
    ;

    const activeView = ref('table');
    watch(activeView, view => {
      if(view === 'map' && !mapEntries.value.length) fetchMapEntries();
    }, { immediate: true });

    return {
      gridId,
      activeView,
      customersTable,
      createLink,
      pgRestOptionsCustomers,
      columns,
      mapEntries,
      // openCreateCustomerModal,
      ISSUES_MAP,
    };
  },

  components: {
    NxtTable,
    MapClustered,
  },
};
</script>
