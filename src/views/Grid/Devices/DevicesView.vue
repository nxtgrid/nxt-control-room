<template>
<nxt-table
  title="Devices"
  :columns="columns"
  :pg-rest-options="pgRestOptionsDevices"
  :row-link-generator="createLink"
  :hidden-filters="{
    grid_id: gridId
  }"
/>
</template>

<script>
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { useRoute } from 'vue-router';

import NxtTable from '@nxt/components/table/NxtTable.vue';

export default {
  setup() {
    useDashboardUiStore().addBreadCrumbs([ { label: 'Devices' } ]);
    const route = useRoute();
    const { gridId } = route.params;

    const createLink = ({ id }) => `/grid/${ gridId }/device/${ id }/`;

    const pgRestOptionsDevices = {
      from: 'devices',
      select: `
        id,
        external_reference,
        nickname,
        device_type:device_types(
          name
        )
      `,
      withDeleted: true,
    };

    const columns = [
      {
        field: 'external_reference',
        header: 'Device',
        component: 'DeviceName',
        sortable: true,
        createLink,
      },
      {
        field: 'device_type.name',
        header: 'Type',
      },
    ];

    return { gridId, pgRestOptionsDevices, columns, createLink };
  },

  components: { NxtTable },
};
</script>
