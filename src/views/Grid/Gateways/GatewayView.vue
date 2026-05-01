<template>
<section class="card" v-if="gateway">
  <header class="card-header">
    <h1 class="h2" >
      Gateway {{ gateway.external_reference }}
    </h1>
    <nxt-button
      class="pull-right"
      title="Remove Gateway"
      icon-name="mdiCloseNetworkOutline"
      icon-only
      @click="openRemoveGatewayModal"
    />
  </header>
  <dl class="details-list">
    <dt>Number of meters</dt>
    <dd>{{ gateway.num_meters }}</dd>
  </dl>
</section>
<section
  v-if="gatewayConnectivityUrl"
  class="card mt-1"
>
  <header class="card-header">
    <div class="pull-right">
      <period-picker-dialog
        initial="Last 90 days"
        max="today"
        @pick="val => range = val"
      />
    </div>
  </header>
  <iframe
    :src="gatewayConnectivityUrl"
    width="100%"
    height="300"
    frameborder="0"
  ></iframe>
</section>
</template>

<script>
import { ref, computed } from 'vue';
import { stringify } from 'qs';
import { useRoute, useRouter } from 'vue-router';
import { useNxtModal } from '@nxt/components/NxtModal';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { useAccountStore } from '@nxt/libraries/api-connection';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useParamValidityCheck } from '@/composables/useParamValidityCheck';

import { PeriodPickerDialog } from '@nxt/components';
import RemoveGatewayModal from '@/components/Modals/RemoveGatewayModal/RemoveGatewayModal.vue';

const { VITE_GRAFANA_API_URL } = import.meta.env;

export default {
  setup() {
    const route = useRoute();
    const router = useRouter();
    const accountStore = useAccountStore();
    const uiStore = useDashboardUiStore();
    const nxtModal = useNxtModal();
    const paramValityCheck = useParamValidityCheck();

    const { gridId, gatewayId } = route.params;
    uiStore.addBreadCrumbs([ { label: 'Hardware', path: `/grid/${ gridId }/hardware` } ]);

    const gateway = ref();

    const range = ref({
      from: null,
      to: null,
    });

    const openRemoveGatewayModal = () => {
      nxtModal.open(RemoveGatewayModal, {
        props: {
          header: 'Remove Gateway',
        },
        data: {
          id: gateway.value.id,
          external_reference: gateway.value.external_reference,
          num_meters: gateway.value.num_meters,
        },
        onDone: ({ redirect }) => {
          if(redirect) router.push(`/grid/${ gridId }/hardware`);
        },
      });
    };

    accountStore.checkGrafanaToken();

    const gatewayConnectivityUrl = computed(() => {
      if(!accountStore.grafanaToken) return null;
      const params = {
        theme: 'light',
        from: range.value.from,
        to: range.value.to,
        'var-dcu_id': gatewayId,
        'auth_token': accountStore.grafanaToken,
        panelId: 22,
      };

      return VITE_GRAFANA_API_URL + '?' + stringify(params);
    });

    supabaseRepo.client
      .from('dcus')
      .select(`
        id,
        external_reference,
        grid:grids(id),
        meters(count)
      `)
      .eq('id', gatewayId)
      .maybeSingle()
      .then(supabaseRepo.handleResponse)
      .then(({ meters, ...gatewayRest }) => {
        paramValityCheck.forGateway({ gridId: gatewayRest.grid.id });
        gateway.value = { ...gatewayRest, num_meters: meters[0].count };
        uiStore.addBreadCrumbs([ { label: 'Gateway ' + gatewayRest.external_reference } ]);
      })
    ;

    return { gateway, gatewayConnectivityUrl, range, openRemoveGatewayModal };
  },

  components: { PeriodPickerDialog },
};
</script>
