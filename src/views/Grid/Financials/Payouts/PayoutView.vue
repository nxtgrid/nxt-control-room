<template>
<section
  v-if="payout"
  class="card"
  style="max-width: 520px;"
>
  <header class="card-header">
    <h2 class="h2">Payout ID: {{ payout.id }}</h2>
  </header>
  <dl class="details-list">
    <dt>
      Start
    </dt>
    <dd>
      {{ prettyDate(payout.started_at, { withTime: false }) }}
    </dd>
    <dt>
      End
    </dt>
    <dd>
      {{ prettyDate(payout.ended_at, { withTime: false }) }}
    </dd>
    <dt>
      Status
    </dt>
    <dd>
      {{ payout.payout_status }}
    </dd>
  </dl>
  <footer class="card-footer">
    <nxt-button
      :href="payout.draft_link"
      variant="primary"
      target="_blank"
      size="small"
      class="pull-right"
    >
      Open payout
    </nxt-button>
  </footer>
</section>
</template>

<script>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { useEntityStore } from '@/stores/entity';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { prettyLocalizedDateTime } from '@nxt/libraries/date-helpers';

export default {
  setup() {
    const route = useRoute();
    const uiStore = useDashboardUiStore();
    const payout = ref();
    const { gridId, payoutId } = route.params;

    uiStore.addBreadCrumbs([
      { label: 'Financials', path: `/grid/${ gridId }/financials` },
      { label: 'Payouts', path: `/grid/${ gridId }/financials/payouts` },
    ]);

    supabaseRepo.client
      .from('payouts')
      .select(`
        id,
        created_at,
        started_at,
        ended_at,
        proposed_amount,
        payout_status,
        draft_link
      `)
      .eq('id', payoutId)
      .maybeSingle()
      .then(supabaseRepo.handleResponse)
      .then(_payout => {
        payout.value = _payout;
        uiStore.addBreadCrumbs([ { label: _payout.id } ]);
      })
    ;

    const timezone = useEntityStore().gridMeta?.timezone;
    const prettyDate = prettyLocalizedDateTime(timezone);

    return { payout, prettyDate };
  },
};
</script>
