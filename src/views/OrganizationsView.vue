<template>
<nxt-table
  ref="developersTable"
  title="Developers"
  :columns="columns"
  :pg-rest-options="pgRestOptionsOrganizations"
  :row-link-generator="createLink"
  :initial-variables="{
    sort: 'name',
    order: 'asc',
  }"
>
  <template v-slot:header>
    <nxt-button
      title="Add a new organization"
      icon-name="mdiOfficeBuildingPlusOutline"
      icon-only
      @click="openNewOrganizationModal"
    />
  </template>
</nxt-table>
</template>

<script>
import { ref } from 'vue';
import { useNxtModal } from '@nxt/components/NxtModal';

import { NxtTable } from '@nxt/components';
import AddOrganizationModal from '@/components/Modals/AddOrganizationModal/AddOrganizationModal.vue';

export default {
  setup() {
    const nxtModal = useNxtModal();
    const developersTable = ref();

    const pgRestOptionsOrganizations = {
      from: 'organizations',
      select: 'id, name',
    };

    const createLink = ({ id }) => `/organization/${ id }/`;

    const openNewOrganizationModal = () => {
      nxtModal.open(AddOrganizationModal, {
        props: {
          header: 'Add an organization',
        },
        onDone: developersTable.value.refresh,
      });
    };

    const columns = [
      {
        field: 'id',
        header: 'ID',
      },
      {
        field: 'name',
        header: 'Name',
        sortable: true,
        createLink,
      },
    ];

    return {
      developersTable,
      pgRestOptionsOrganizations,
      columns,
      createLink,
      openNewOrganizationModal,
    };
  },

  components: { NxtTable },
};
</script>
