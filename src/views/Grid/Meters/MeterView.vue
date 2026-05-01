<template>
<div v-if="meter && gridFsData" class="map-square-layout">
  <section class="card map-square-layout__content">
    <meter-overview-header :meter="meter" />
    <meter-overview-items
      :meter="meter"
      :grid-fs-data="gridFsData"
      :is-lorawan="isLorawan"
    />
    <meter-overview-actions
      :meter="meter"
      :grid-fs-data="gridFsData"
      :minimal-ui="[ 'INSTALLING', 'COMMISSIONING' ].includes(meterInstallStatus)"
      :is-lorawan="isLorawan"
      @refresh="fetchMeterData"
    />
  </section>
  <map-square :lng-lat="meter.pole?.location_geom.coordinates ?? [ meter.longitude, meter.latitude ]" />
</div>
<template v-else>
  <div class="scc-card" style="height: 250px"></div>
  <div class="scc-card mt-1"></div>
  <div class="scc-card mt-1" style="height: 300px"></div>
</template>

<section
  v-if="meter?.connection"
  class="card card--with-table mb-1"
>
  <header class="card-header">
    <h2 class="h2">Notes</h2>
  </header>
  <note-form
    :customer-id="meter.connection.customer.id"
    :connection-id="meter.connection.id"
    :meter-id="meter.id"
    :on-success="fetchNotes"
  />
  <nxt-table
    provider="raw-data"
    :data-entries="notes"
    :columns="notesColumns"
    :on-edit-click="doEditNote"
    variant="in-card"
    :pagination="false"
  />
</section>

<meter-working-data
  v-if="meterInstallStatus === 'SUCCESSFUL'"
  :meter="meter"
  :is-lorawan="isLorawan"
/>
<meter-commissioning-data
  v-if="meterInstallStatus === 'COMMISSIONING'"
  :meter-id="meter.id"
  :commissioning-data="meter.last_install_session.commissioning"
  @status-change="fetchMeterData"
/>
<meter-installing-data
  v-if="meterInstallStatus === 'INSTALLING'"
  :import-data="meter.last_install_session.import"
  @status-change="fetchMeterData"
/>
</template>

<script>
import { ref, computed, onBeforeMount, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { useAccountStore, useRealtime } from '@nxt/libraries/api-connection';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { useParamValidityCheck } from '@/composables/useParamValidityCheck';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { NxtTable, NoteForm } from '@nxt/components';
import MeterOverviewHeader from '@/components/Meter/MeterOverviewCard/MeterOverviewHeader.vue';
import MeterOverviewItems from '@/components/Meter/MeterOverviewCard/MeterOverviewItems.vue';
import MeterOverviewActions from '@/components/Meter/MeterOverviewCard/MeterOverviewActions.vue';
import MeterWorkingData from '@/components/Meter/MeterWorkingData.vue';
import MeterCommissioningData from '@/components/Meter/MeterCommissioningData.vue';
import MeterInstallingData from '@/components/Meter/MeterInstallingData.vue';
import MapSquare from '@/components/Maps/MapSquare.vue';

export default {
  setup() {
    const route = useRoute();
    const accountStore = useAccountStore();
    const uiStore = useDashboardUiStore();
    const paramValityCheck = useParamValidityCheck();
    const { gridId, meterId } = route.params;

    uiStore.addBreadCrumbs([ { label: 'Meters', path: `/grid/${ gridId }/meters/` } ]);


    /**
     * Meter
    **/

    const meter = ref();
    const fetchMeterData = () => supabaseRepo
      .getMeter(meterId)
      .then(_meter => {
        meter.value = _meter;
      })
    ;

    const isLorawan = computed(() => meter.value?.communication_protocol === 'CALIN_LORAWAN');

    const meterInstallStatus = computed(() => {
      if(!meter.value) return;
      if(!meter.value.last_install_session) return 'SUCCESSFUL'; // Old meters
      if(meter.value.last_install_session.import?.status !== 'SUCCESSFUL')
        return 'INSTALLING';
      if(meter.value.last_install_session.commissioning?.status !== 'SUCCESSFUL')
        return 'COMMISSIONING';
      return 'SUCCESSFUL';
    });


    /**
     * Grid FS Data
    **/

    const gridFsData = ref();
    const fetchGridFsData = () => supabaseRepo.client
      .from('grids')
      .select(`
        id,
        is_fs_on,
        is_fs_on_updated_at,
        should_fs_be_on,
        should_fs_be_on_updated_at
      `)
      .eq('id', gridId)
      .maybeSingle()
      .then(supabaseRepo.handleResponse)
      .then(grid => { gridFsData.value = grid; })
    ;
    fetchGridFsData();


    /**
     * Notes
    **/

    const notes = ref([]);
    const fetchNotes = () => supabaseRepo.client
      .from('notes')
      .select(`
        id,
        created_at,
        message,
        author:accounts(
          full_name,
          member:members(
            id
          )
        )
      `)
      .eq('meter_id', meterId)
      .limit(3)
      .then(supabaseRepo.handleResponse)
      .then(_notes => {
        notes.value = _notes;
      })
    ;

    fetchNotes();

    const notesColumns = [
      {
        field: 'created_at',
        header: 'Date',
        component: 'DateTime',
      },
      {
        field: 'author.full_name',
        header: 'Author',
      },
      {
        field: 'message',
        header: 'Message',
        component: 'Note',
      },
      {
        hasEdit: true,
        allowEdit: data => data.author?.member?.id === accountStore.myProfile.member?.id,
        editIcon: 'mdiTextBoxEditOutline',
      },
    ];

    const doEditNote = ({ id, message }) => {
      const newMessage = prompt('Update note', message);
      if(newMessage && newMessage !== message) {
        supabaseRepo.client
          .from('notes')
          .update({ message: newMessage })
          .eq('id', id)
          .then(supabaseRepo.handleResponse)
          .then(fetchNotes)
        ;
      }
    };


    /**
     * Realtime
    **/

    let channelUnsubscribe;

    const initRealtime = () => {
      channelUnsubscribe = useRealtime().addChannel(sbClient => {
        const channel = sbClient.channel('ayrton_meter');

        channel.on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'meters',
          filter: `id=eq.${ meterId }`,
        }, fetchMeterData);

        channel.on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'grids',
          filter: `id=eq.${ gridId }`,
        }, fetchGridFsData);

        channel.on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'dcus',
          filter: `id=eq.${ meter.value.gateway.id }`,
        }, fetchMeterData);

        return channel;
      });
    };

    onBeforeMount(async () => {
      await fetchMeterData();
      paramValityCheck.forMeter({ gridId: meter.value.connection?.customer.grid.id });
      const label = meter.value.external_reference;
      uiStore.addBreadCrumbs([ { label } ]);
      uiStore.setPageTitle(`Meter ${ label }`);
      initRealtime();
    });

    onBeforeUnmount(() => { channelUnsubscribe?.(); });

    return {
      gridFsData,
      meter,
      isLorawan,
      meterInstallStatus,
      fetchMeterData,
      notes,
      fetchNotes,
      notesColumns,
      doEditNote,
    };
  },

  components: {
    NxtTable,
    MeterOverviewHeader,
    MeterOverviewItems,
    MeterOverviewActions,
    MeterWorkingData,
    MeterCommissioningData,
    MeterInstallingData,
    MapSquare,
    NoteForm,
  },
};
</script>
