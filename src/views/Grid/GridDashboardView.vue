<template>
<div class="grid-3">
  <grid-alert :grid-status="gridStatus" :grid-gateways="gridGateways" />

  <section class="card grid-3__3-columns">
    <grid-status-header
      :grid-status="gridStatus"
      :grid-id="gridId"
      :grid-name="gridMeta?.name"
      :customer-meter-link="`/grid/${ gridId }/meters/`"
    />
    <grid-mqtt-status
      v-if="showProductionInfo"
      :grid-meta="gridMeta"
    />
  </section>

  <section
    v-if="iframeChartUrl"
    class="card grid-3__3-columns"
  >
    <header class="card-header">
      <div class="pull-right">
        <period-picker-dialog
          initial="Last 7 days"
          max="today"
          @pick="val => range = val"
        />
      </div>
    </header>
    <iframe
      :src="iframeChartUrl"
      width="100%"
      height="300"
      frameborder="0"
    ></iframe>
  </section>

  <block-uptime
    v-if="gridMeta"
    :grid-meta="gridMeta"
    class="card dashboard-card dashboard-card--centered"
  />

  <block-revenue
    v-if="gridMeta"
    :grid-meta="gridMeta"
    :num-customers="gridStatus.customer_count"
    class="card dashboard-card"
  />
</div>
</template>

<script>
import { ref, computed, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { stringify } from 'qs';
import { useEntityStore } from '@/stores/entity';
import { useAccountStore, useRealtime } from '@nxt/libraries/api-connection';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useToast } from 'vue-toastification';
import { storeToRefs } from 'pinia';

import GridAlert from '@/components/Dashboard/GridAlert.vue';
import GridStatusHeader from '@nxt/components/dashboard/GridStatusHeader.vue';
import GridMqttStatus from '@/components/Dashboard/GridMqttStatus/GridMqttStatus.vue';
import { PeriodPickerDialog } from '@nxt/components';

import { BlockRevenue, BlockUptime } from '@nxt/components/dashboard/blocks';

const { VITE_GRAFANA_API_URL } = import.meta.env;

export default {
  setup() {
    const route = useRoute();
    const accountStore = useAccountStore();
    const { gridMeta } = storeToRefs(useEntityStore());
    const toast = useToast();
    const { gridId } = route.params;

    const showProductionInfo = computed(() =>
      gridMeta.value?.generation_external_gateway_id && gridMeta.value?.is_generation_managed_by_nxt_grid);

    const gridStatus = ref({});
    const getGridStatus = () => supabaseRepo.client
      .rpc('get_grid_status', { grid_id: gridId })
      .maybeSingle()
      .then(supabaseRepo.handleResponse)
      .then(_gridStatus => { gridStatus.value = _gridStatus; })
      .catch(err => {
        const title = 'Error fetching grid status info';
        console.error(title, err);
        toast.error(`${ title }: ${ err.message }`);
      })
    ;
    getGridStatus();

    const gridGateways = ref([]);
    const getGatewaysStatus = () => supabaseRepo.client
      .from('dcus')
      .select('is_online')
      .eq('grid_id', gridId)
      .then(supabaseRepo.handleResponse)
      .then(_gateways => { gridGateways.value = _gateways; })
      .catch(err => {
        const title = 'Error fetching grid gateway info';
        console.error(title, err);
        toast.error(`${ title }: ${ err.message }`);
      })
    ;
    getGatewaysStatus();


    /**
     * Grafana Chart
    **/

    const range = ref({
      from: null,
      to: null,
    });

    accountStore.checkGrafanaToken();

    const iframeChartUrl = computed(() => {
      if(!gridMeta.value?.name ||
        !showProductionInfo.value ||
        !accountStore.grafanaToken
      ) return null;

      const params = {
        theme: 'light',
        from: range.value.from,
        to: range.value.to,
        'var-grid_name': gridMeta.value.name,
        'var-victron_id': gridMeta.value.generation_external_site_id,
        'auth_token': accountStore.grafanaToken,
        panelId: 18,
      };

      return VITE_GRAFANA_API_URL + '?' + stringify(params);
    });


    /**
     * Realtime
    **/

    const channelUnsubscribe = useRealtime().addChannel(sbClient => {
      const channel = sbClient.channel('ayrton_grid_dashboard');

      channel.on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'grids',
        filter: `id=eq.${ gridId }`,
      }, getGridStatus);

      channel.on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'ducs',
        filter: `grid_id=eq.${ gridId }`,
      }, getGatewaysStatus);

      return channel;
    });

    onBeforeUnmount(channelUnsubscribe);

    return { gridId, gridMeta, showProductionInfo, gridStatus, gridGateways, range, iframeChartUrl };
  },

  components: { GridAlert, GridStatusHeader, GridMqttStatus, PeriodPickerDialog, BlockUptime, BlockRevenue },
};
</script>
