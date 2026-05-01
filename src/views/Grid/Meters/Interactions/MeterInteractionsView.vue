<template>
<meter-interactions-table
  v-if="meter"
  :meter_id="meter.id"
  :meter-reference="meter.externalReference"
  :use-advanced="true"
/>
</template>

<script>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { MeterInteractionsTable } from '@nxt/components/tables';

export default {
  setup() {
    const route = useRoute();
    const uiStore = useDashboardUiStore();

    const { gridId, meterId } = route.params;
    uiStore.addBreadCrumbs([ { label: 'Meters', path: `/grid/${ gridId }/meters/` } ]);

    const meter = ref();

    supabaseRepo
      .getMeterMeta(meterId)
      .then(_meter => {
        meter.value = _meter;
        uiStore.addBreadCrumbs([
          { label: _meter.external_reference, path: `/grid/${ gridId }/meter/${ meterId }` },
          { label: 'Interactions' },
        ]);
        uiStore.setPageTitle(`Meter ${ _meter.external_reference } interactions`);
      })
    ;

    return { meter };
  },

  components: { MeterInteractionsTable },
};
</script>
