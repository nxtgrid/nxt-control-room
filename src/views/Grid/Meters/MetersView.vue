<template>
<nxt-table
  v-if="activeView === 'table'"
  ref="metersTable"
  title="Meters"
  :columns="columns"
  :pg-rest-options="pgRestOptionsMeters"
  :row-link-generator="createLink"
  :disable-row-if="disableRowBasedOnHardwareImport"
  :initial-variables="{
    sort: 'is_starred',
    order: 'desc',
  }"
  :hidden-filters="{
    grid_id: gridId
  }"
>
  <template #header="{ doDownload }">
    <nxt-button
      title="View on map"
      icon-name="mdiEarth"
      icon-only
      @click="activeView = 'map'"
    />
    <nxt-button
      title="Download a list of meters"
      icon-name="mdiDownload"
      icon-only
      @click="doDownload()"
    />
  </template>
</nxt-table>
<map-clustered
  v-if="activeView === 'map'"
  :grid-id="gridId"
  :entries="mapEntries"
  :generate-link-function="createLink"
  marker-type="meter"
  :format-map="ISSUES_MAP"
  :fly-to="mapFocus"
  :active-meta-layers="mapMetaLayers"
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
import { clone } from 'ramda';
import { ref, watch, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useRealtime } from '@nxt/libraries/api-connection';
import { useEntityStore } from '@/stores/entity';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { disableRowBasedOnHardwareImport } from '@/lib/interaction-helpers';
import { ISSUES_MAP } from '@nxt/libraries/format-maps';
import { SUPABASE_QUERY_LIMIT } from '@nxt/libraries/constants';

import NxtTable from '@nxt/components/table/NxtTable.vue';
import MapClustered from '@/components/Maps/MapClustered.vue';

export default {
  setup() {
    useDashboardUiStore().addBreadCrumbs([ { label: 'Meters' } ]);
    const route = useRoute();
    const metersTable = ref();
    const { gridId } = route.params;
    const isDualMeterGrid = useEntityStore().gridMeta.uses_dual_meter_setup;

    const createLink = ({ id }) => `/grid/${ gridId }/meter/${ id }/`;

    const toggleStar = meter => supabaseRepo.client
      .from('meters')
      .update({ is_starred: !meter.is_starred })
      .eq('id', meter.id)
      .select('id, is_starred')
      .single()
      .then(supabaseRepo.handleResponse)
      .then(({ id, is_starred }) => {
        // We make it pretty hard to do INLINE TABLE UPDATES to make
        // sure this is intended behavior and preferably avoided
        const allMeters = metersTable.value.entries;
        const newMeters = allMeters.map(meter => {
          const newMeter = clone(meter);
          if(newMeter.id === id) newMeter.is_starred = is_starred;
          return newMeter;
        });
        metersTable.value.updateTableValues(newMeters);
      })
      .catch(err => { console.error(err); })
    ;

    const pgRestOptionsMeters = {
      from: 'meters_with_account_and_statuses',
      select: `
        id,
        grid_id,
        is_starred,
        external_reference,
        nickname,
        install_status,
        full_name,
        phone,
        meter_type,
        last_seen_at,
        is_hidden_from_reporting,
        is_manual_mode_on,
        is_test_mode_on,
        open_issue,
        longitude,
        latitude,
        ...poles(
          location_geom
        ),
        last_install_session:last_metering_hardware_install_session_id (
          import:last_metering_hardware_import_id(
            operation:metering_hardware_import_operation,
            status:metering_hardware_import_status
          )
        )
      `,
      searchPaths: [ 'external_reference', 'nickname',  'full_name' ],
      download: {
        fileName: 'Meters',
        select: `
          Meter:external_reference,
          InstallStatus:install_status,
          Customer:full_name,
          Phone:phone,
          MeterType:meter_type,
          Meter Phase:meter_phase,
          PowerLimit:power_limit,
          LastSeenAt:last_seen_at,
          ...dcus(
            Gateway:external_reference
          ),
          ...connections(
            ConnectionUUID:upload_uuid
          )
        `,
      },
    };

    const columns = [
      {
        field: 'is_starred',
        component: 'Star',
        onClick: toggleStar,
      },
      {
        field: 'external_reference',
        header: 'Meter',
        component: 'DeviceName',
        sortable: true,
        createLink,
      },
      {
        field: 'install_status',
        header: 'Status',
        component: 'MeteringHardwareStatus',
        filterOptions: {
          type: 'select',
          placeholder: 'Install status',
          options: [
            {
              value: 'SUCCESSFUL',
              label: 'Install successful',
            },
            {
              value: 'FAILED',
              label: 'Install failed',
            },
            {
              value: 'PENDING',
              label: 'Install waiting',
            },
            {
              value: 'PROCESSING',
              label: 'Install processing',
            },
          ],
          field: 'install_status',
        },
      },
      {
        field: 'full_name',
        header: 'Customer',
        sortable: true,
      },
      {
        field: 'phone',
        header: 'Phone',
        component: 'PhoneNumber',
      },
      isDualMeterGrid && {
        field: 'meter_type',
        header: 'Type',
        component: 'FormatText',
        sortable: true,
        filterOptions: {
          type: 'select',
          placeholder: 'Meter type',
          options: [
            {
              value: 'HPS',
              label: 'High Priority Service',
            },
            {
              value: 'FS',
              label: 'Full Service',
            },
          ],
          field: 'meter_type',
        },
      },
      {
        field: 'last_seen_at',
        header: 'Last seen at',
        component: 'DateTime',
      },
      {
        field: 'is_hidden_from_reporting',
        component: 'Icons',
        elevated: true,
      },
    ].filter(Boolean);


    /**
     * Map
    **/

    const { displayMode, mapFocus, mapMetaLayers } = route.query;

    const mapEntries = ref([]);

    const fetchMapEntries = () => supabaseRepo.client
      .from(pgRestOptionsMeters.from)
      .select(pgRestOptionsMeters.select)
      .eq('grid_id', gridId)
      .limit(SUPABASE_QUERY_LIMIT)
      .then(supabaseRepo.handleResponse)
      .then(entries => { mapEntries.value = entries; })
    ;

    const activeView = ref(displayMode ?? 'table');
    watch(activeView, view => {
      if(view === 'map' && !mapEntries.value.length) fetchMapEntries();
    }, { immediate: true });


    /**
     * Realtime
    **/

    const refreshTable = () => { metersTable.value?.refresh(); };

    const channelUnsubscribe = useRealtime().addChannel(sbClient => {
      const channel = sbClient.channel('ayrton_meters');

      channel.on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'meters',
        filter: `rls_grid_id=eq.${ gridId }`,
      }, refreshTable);

      return channel;
    });

    onBeforeUnmount(channelUnsubscribe);

    return {
      metersTable,
      gridId,
      pgRestOptionsMeters,
      columns,
      mapEntries,
      createLink,
      disableRowBasedOnHardwareImport,
      activeView,
      mapFocus,
      mapMetaLayers,
      ISSUES_MAP,
    };
  },

  components: {
    NxtTable,
    MapClustered,
  },
};
</script>
