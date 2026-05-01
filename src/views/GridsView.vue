<template>
<nxt-table
  ref="gridsTable"
  title="Grids"
  :columns="columns"
  :pg-rest-options="pgRestOptionsGrids"
  :row-link-generator="createLink"
  :initial-variables="{
    sort: 'name',
    order: 'asc',
  }"
  :hidden-filters="{
    organization_id: myOrgId,
  }"
>
  <template v-slot:header>
    <nxt-button
      title="Create a new grid"
      icon-name="mdiViewGridPlusOutline"
      icon-only
      @click="openNewGridModal"
    />
  </template>
</nxt-table>
</template>

<script>
import { ref, onBeforeUnmount } from 'vue';
import { useAccountStore, useRealtime } from '@nxt/libraries/api-connection';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useMqtt } from '@nxt/composables/useMqtt';
import { useNxtModal } from '@nxt/components/NxtModal';

import { NxtTable } from '@nxt/components';
import AddGridModal from '@/components/Modals/AddGridModal/AddGridModal.vue';

// import { featurePresentation } from '@/lib/feature-presentation';

export default {
  setup() {
    const nxtModal = useNxtModal();
    const myOrgId = useAccountStore().myOrgIdForFiltering;
    const gridsTable = ref();

    const { mqttData, subscribeGrids } = useMqtt();
    let destroyMqttClients = () => {};

    const pgRestOptionsGrids = {
      from: 'grids',
      select: `
        id,
        identifier,
        name,
        is_fs_on,
        is_generation_managed_by_nxt_grid,
        generation_external_gateway_id,
        organization:organizations(
          name
        ),
        gateways:dcus(
          is_online
        )
      `,
      searchPaths: [ 'name' ],
    };

    supabaseRepo.client
      .from('grids')
      .select('generation_external_gateway_id, is_generation_managed_by_nxt_grid')
      .then(supabaseRepo.handleResponse)
      .then(grids => grids
        .filter(({ is_generation_managed_by_nxt_grid, generation_external_gateway_id }) =>
          is_generation_managed_by_nxt_grid && !!generation_external_gateway_id)
        .map(({ generation_external_gateway_id }) => generation_external_gateway_id),
      )
      .then(ids => subscribeGrids(ids, [ 'powerConsumption', 'batteryState' ]))
      .then(clients => { destroyMqttClients = clients.destroy; })
    ;

    const openNewGridModal = () => {
      nxtModal.open(AddGridModal, {
        props: {
          header: 'Create a new grid',
        },
        onDone: gridsTable.value.refresh,
      });
    };

    const createLink = ({ id }) => `/grid/${ id }/`;

    const columns = [
      {
        field: 'identifier',
        header: 'UID',
        sortable: true,
      },
      {
        field: 'name',
        header: 'Name',
        sortable: true,
        createLink,
      },
      {
        field: 'organization.name',
        header: 'Organization',
        sortable: true,
      },
      {
        field: 'gateways',
        header: 'Metering online',
        component: 'MeteringStatus',
      },
      {
        field: 'is_fs_on',
        header: 'Full service',
        component: 'OnOff',
        sortable: true,
      },
      {
        field: 'powerConsumption',
        header: 'Power consumption',
        component: 'Mqtt',
        mqttData,
      },
      {
        field: 'batteryState',
        header: 'Battery state',
        component: 'Mqtt',
        mqttData,
      },
      {
        field: 'powerConsumption',
        component: 'MqttConnection',
        mqttData,
      },
    ];

    // featurePresentation.show();

    /**
     * Realtime
    **/

    const refreshTable = () => { gridsTable.value?.refresh(); };

    const channelUnsubscribe = useRealtime().addChannel(sbClient => {
      const channel = sbClient.channel('ayrton_grids');

      channel.on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'grids',
        filter: myOrgId ? `organization_id=eq.${ myOrgId }` : undefined,
      }, refreshTable);

      channel.on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'ducs',
        filter: myOrgId ? `rls_organization_id=eq.${ myOrgId }` : undefined,
      }, refreshTable);

      return channel;
    });


    onBeforeUnmount(() => {
      destroyMqttClients();
      channelUnsubscribe();
    });

    return {
      myOrgId,
      gridsTable,
      createLink,
      openNewGridModal,
      columns,
      pgRestOptionsGrids,
    };
  },

  components: { NxtTable },
};
</script>
