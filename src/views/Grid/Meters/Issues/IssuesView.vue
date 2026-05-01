<template>
<nxt-table
  :title="`Meter ${ externalReference } - Issues`"
  :columns="columns"
  :pg-rest-options="pgRestOptions"
  :initial-variables="{
    sort: 'started_at',
    order: 'desc',
  }"
  :hidden-filters="{
    meter_id: meterId
  }"
></nxt-table>
</template>

<script>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';

import NxtTable from '@nxt/components/table/NxtTable.vue';

export default {
  setup() {
    const route = useRoute();
    const uiStore = useDashboardUiStore();

    const { gridId, meterId } = route.params;
    uiStore.addBreadCrumbs([ { label: 'Meters', path: `/grid/${ gridId }/meters/` } ]);

    const externalReference = ref();

    supabaseRepo
      .getMeterMeta(meterId)
      .then(({ external_reference }) => {
        externalReference.value = external_reference;
        uiStore.addBreadCrumbs([
          { label: external_reference, path: `/grid/${ gridId }/meter/${ meterId }` },
          { label: 'Issues' },
        ]);
        uiStore.setPageTitle(`Meter ${ external_reference } issues`);
      })
    ;

    const columns = [
      {
        field: 'started_at',
        header: 'Date',
        component: 'DateTime',
        sortable: true,
      },
      {
        field: 'issue_type',
        header: 'Issue Type',
        component: 'FormatText',
      },
      {
        field: 'issue_status',
        header: 'Status',
        component: 'FormatText',
      },
      {
        field: 'external_reference',
        header: 'Jira',
        component: 'ExternalLink',
        linkType: 'JIRA',
        hideWhenAllNil: true,
      },
    ];

    const pgRestOptions = {
      from: 'issues',
      select: 'id, started_at, issue_type, issue_status, external_reference',
      withDeleted: true,
    };

    return {
      meterId,
      externalReference,
      columns,
      pgRestOptions,
    };
  },

  components: { NxtTable },
};
</script>
