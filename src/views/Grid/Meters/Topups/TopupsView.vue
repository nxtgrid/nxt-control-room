<template>
<topups-table
  :meter_id="meterId"
  :grid_id="gridId"
  :meter-reference="externalReference"
/>
</template>

<script>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { TopupsTable } from '@nxt/components/tables';

export default {
  setup() {
    const route = useRoute();
    const uiStore = useDashboardUiStore();

    const { gridId, meterId } = route.params;
    uiStore.addBreadCrumbs([ { label: 'Meters', path: `/grid/${ gridId }/meters/` } ]);

    const externalReference = ref('');

    supabaseRepo
      .getMeterMeta(meterId)
      .then(({ external_reference }) => {
        externalReference.value = external_reference;
        uiStore.addBreadCrumbs([
          { label: external_reference, path: `/grid/${ gridId }/meter/${ meterId }` },
          { label: 'Top-ups' },
        ]);
        uiStore.setPageTitle(`Meter ${ external_reference } top-ups`);
      })
    ;

    return {
      gridId,
      meterId,
      externalReference,
    };
  },

  components: { TopupsTable },
};
</script>
