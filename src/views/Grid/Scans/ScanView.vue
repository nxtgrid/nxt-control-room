<template>
<div class="grid-3 mb-2">
  <h2 class="h2">
    Meter Scan
  </h2>
</div>
<nxt-table
  v-if="activeView === 'table' && columns"
  title="Scan meter interactions"
  :columns="columns"
  :pg-rest-options="pgRestOptions"
  :on-row-click="openDeliveryDetailsModal"
  :initial-variables="{
    sort: 'updated_at',
    order: 'desc',
  }"
  :hidden-filters="{
    batch_execution_id: batchExecutionId,
  }"
>
  <template v-slot:header>
    <nxt-button
      title="View on map"
      icon-name="mdiEarth"
      icon-only
      @click="activeView = 'map'"
    />
  </template>
</nxt-table>
<map-clustered
  v-if="activeView === 'map'"
  :grid-id="gridId"
  :entries="mapEntries"
  :generate-link-function="createMeterLink"
  marker-type="command:scan"
  :format-map="METER_INTERACTIONS_MAP"
  style="z-index: 1;"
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
import { useNxtModal } from '@nxt/components/NxtModal';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { METER_INTERACTIONS_MAP } from '@nxt/libraries/format-maps';
import { SUPABASE_QUERY_LIMIT } from '@nxt/libraries/constants';

import NxtTable from '@nxt/components/table/NxtTable.vue';
import MapClustered from '@/components/Maps/MapClustered.vue';
import { DeliveryDetailsModal } from '@nxt/components/modals';

export default {
  setup() {
    const route = useRoute();
    const nxtModal = useNxtModal();
    const { gridId, scanId: batchExecutionId } = route.params;

    useDashboardUiStore().addBreadCrumbs([
      { label: 'Hardware', path: `/grid/${ gridId }/hardware` },
      { label: 'Meter scan' },
    ]);

    const createMeterLink = data => `/grid/${ gridId }/meter/${ data.meter.id }`;
    const columns = ref([]);

    const pgRestOptions = {
      from: 'meter_interactions',
      select: `
        id,
        updated_at,
        meter_interaction_type,
        meter_interaction_status,
        result_value,
        delivery_failure_history,

        meter:meters(
          id,
          external_reference,
          meter_type,
          longitude,
          latitude,
          ...poles(
            location_geom
          ),
          gateway:dcus(
            external_reference
          )
        )
      `,
      withDeleted: true,
    };

    supabaseRepo.client
      .from('directive_batch_executions')
      .select('...directive_batch_id(task_type)')
      .eq('id', batchExecutionId)
      .single()
      .then(supabaseRepo.handleResponse)
      .then(({ task_type }) => {
        columns.value = [
          {
            field: 'updated_at',
            header: 'Updated at',
            component: 'DateTime',
            withSeconds: true,
          },
          {
            field: 'meter.external_reference',
            header: 'Meter',
            createLink: createMeterLink,
          },
          {
            field: 'meter.gateway.external_reference',
            header: 'Gateway',
          },
          {
            field: 'meter_interaction_type',
            header: 'Command',
            component: 'FormatText',
          },
          {
            field: 'meter_interaction_type',
            header: 'Result',
            component: 'FormatResultValue',
            sortable: true,
            sortField: METER_INTERACTIONS_MAP[task_type]?.resultField,
          },
          {
            field: 'meter_interaction_status',
            header: 'Status',
            component: 'FormatText',
          },
          {
            field: 'meter_interaction_status',
            component: 'RetryInteraction',
          },
        ];
      })
    ;

    const openDeliveryDetailsModal = interactionData => {
      nxtModal.open(DeliveryDetailsModal, {
        props: {
          header: 'Delivery details',
        },
        data: {
          interactionData,
        },
      });
    };

    /**
     * Map
    **/

    const mapEntries = ref([]);

    const fetchMapEntries = () => supabaseRepo.client
      .from(pgRestOptions.from)
      .select(pgRestOptions.select)
      .eq('batch_execution_id', batchExecutionId)
      .limit(SUPABASE_QUERY_LIMIT)
      .then(supabaseRepo.handleResponse)
      .then(entries => entries
        // Make meter main entry and put meter-interaction in a sub-object
        // so it plays nice with the meter map
        .map(({
          meter,
          id,
          updated_at,
          meter_interaction_type,
          meter_interaction_status,
          result_value,
        }) => ({
          ...meter,
          command: {
            id,
            updated_at,
            result_value,
            command_type: meter_interaction_type,
            command_status: meter_interaction_status,
          },
        })),
      )
      .then(entries => { mapEntries.value = entries; })
    ;

    const activeView = ref('table');
    watch(activeView, view => {
      if(view === 'map' && !mapEntries.value.length) fetchMapEntries();
    }, { immediate: true });

    return {
      gridId,
      createMeterLink,
      pgRestOptions,
      columns,
      openDeliveryDetailsModal,
      activeView,
      batchExecutionId,
      mapEntries,
      METER_INTERACTIONS_MAP,
    };
  },

  components: {
    NxtTable,
    MapClustered,
  },
};
</script>
