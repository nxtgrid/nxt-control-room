<template>
<div
  v-if="info"
  class="map-square-layout"
>
  <section class="card map-square-layout__content">
    <header class="card-header">
      <h1 class="h2">
        {{ info.name }} grid info
      </h1>
      <nxt-button
        title="Edit grid"
        class="pull-right"
        icon-name="mdiTextBoxEditOutline"
        icon-only
        @click="openGridEditModal"
      />
    </header>
    <dl class="details-list details-list--large">
      <dt>Developer</dt>
      <dd>{{ info.organization?.name }}</dd>
      <dt>Location</dt>
      <dd><lat-long :lat="info.location_geom?.coordinates[1]" :long="info.location_geom?.coordinates[0]" /></dd>
      <template>
        <dt>Deployed at</dt>
        <dd>{{ info.deployed_at ? prettyDate(info.deployed_at, { withTime: false }) : '-' }}</dd>
      </template>
      <dt>Commissioned at</dt>
      <dd>{{ info.commissioned_at ? prettyDate(info.commissioned_at, { withTime: false }) : '-' }}</dd>
    </dl>

    <!-- <footer
      v-if="info.name === 'Demo Community'"
      class="card-footer"
    >
      <nxt-button
        size="small"
        @click="restRepo.resetDemo()"
      >
        Demo reset
      </nxt-button>
    </footer> -->
    <footer class="card-footer">
      <nxt-button
        size="small"
        @click="downloadPbgConnections"
        icon-name="mdiDownload"
      >
        PBG Connections
      </nxt-button>
    </footer>
  </section>

  <map-square :lng-lat="info.location_geom?.coordinates" :zoom="15" />
</div>

<section
  v-if="info"
  class="card"
>
  <header class="card-header">
    <h1 class="h2">
      Grid configuration
    </h1>
  </header>
  <dl class="details-list details-list--large">
    <grid-info-item
      v-for="item in gridConfigItems"
      :key="item.key"
      :item="item"
      :grid-info="info"
      @change="getGridData"
    />
  </dl>
</section>
</template>

<script>
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useEntityStore } from '@/stores/entity';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useNxtModal } from '@nxt/components/NxtModal';
import { restRepo } from '@/repo/restRepo';
import { prettyLocalizedDateTime } from '@nxt/libraries/date-helpers';

import { LatLong } from '@nxt/components';
import MapSquare from '@/components/Maps/MapSquare.vue';
import GridInfoItem from '@/components/GridInfoItem.vue';
import EditGridModal from '@/components/Modals/EditGridModal/EditGridModal.vue';

export default {
  setup() {
    useDashboardUiStore().addBreadCrumbs([ { label: 'Info' } ]);
    const route = useRoute();
    const nxtModal = useNxtModal();
    const entityStore = useEntityStore();
    const isDualMeterGrid = entityStore.gridMeta.uses_dual_meter_setup;
    const isUsingNxtGeneration = entityStore.gridMeta.is_generation_managed_by_nxt_grid;
    const prettyDate = prettyLocalizedDateTime(entityStore.gridMeta.timezone);

    const info = ref();
    const gridId = parseInt(route.params.gridId);

    const getGridData = () => supabaseRepo.getGridInfo(gridId)
      .then(data => { info.value = data;});

    getGridData();

    const openGridEditModal = () => {
      nxtModal.open(EditGridModal, {
        props: {
          header: 'Edit grid',
        },
        data: {
          gridId,
          timezone: entityStore.gridMeta.timezone,
          deployed_at: info.value.deployed_at,
          commissioned_at: info.value.commissioned_at,
        },
        onDone: getGridData,
      });
    };

    const downloadPbgConnections = () => {
      restRepo.download(gridId, 'pbg-connections');
    };

    const gridConfigItems = computed(() => {
      if(!info.value) return [];
      return [
        {
          name: 'Unique Identifier',
          key: 'identifier',
          editInputType: 'Number',
        },
        {
          name: 'Solar PV',
          key: 'kwp',
          unit: 'kWp',
          blockEdit: isUsingNxtGeneration,
          editInputType: 'Number',
          numberStep: 0.01,
        },
        {
          name: 'Lithium Storage',
          key: 'kwh',
          unit: 'kWh',
          blockEdit: isUsingNxtGeneration,
          editInputType: 'Number',
        },
        {
          name: `${ isDualMeterGrid ? 'High Priority Service ' : '' }Tariff`,
          key: 'kwh_tariff_essential_service',
          unit: '₦/kWh',
          editInputType: 'Number',
        },
        isDualMeterGrid && {
          name: 'Full Service Tariff',
          key: 'kwh_tariff_full_service',
          unit: '₦/kWh',
          editInputType: 'Number',
        },
        isUsingNxtGeneration && {
          name: 'Monthly PV rental fee per kWp',
          key: 'kwp_tariff',
          unit: '$/kWp',
          editInputType: 'Number',
          numberStep: 0.1,
        },
        isUsingNxtGeneration && {
          name: 'Monthly Storage rental fee per kWh',
          key: 'kwh_tariff',
          unit: '$/kWh',
          editInputType: 'Number',
          numberStep: 0.1,
        },
        {
          name: 'Monthly costs',
          key: 'monthly_rental',
          unit: '₦',
          editInputType: 'Number',
          numberStep: 100,
        },
        {
          name: `Default ${ isDualMeterGrid ? 'HPS' : '1 phase' } fee`,
          key: 'default_hps_connection_fee',
          unit: '₦',
          editInputType: 'Number',
          numberStep: 100,
        },
        isDualMeterGrid && {
          name: 'Default FS 1 phase fee',
          key: 'default_fs_1_phase_connection_fee',
          unit: '₦',
          editInputType: 'Number',
          numberStep: 100,
        },
        info.value.is_three_phase_supported && {
          name: `Default ${ isDualMeterGrid ? 'FS ' : '' }3 phase fee`,
          key: 'default_fs_3_phase_connection_fee',
          unit: '₦',
          editInputType: 'Number',
          numberStep: 100,
        },
        {
          name: 'Using VSAT',
          key: 'is_using_vsat',
          editInputType: 'Boolean',
        },
        {
          name: 'Using Mobile Network',
          key: 'is_using_mobile_network',
          editInputType: 'Boolean',
        },
        {
          name: 'Three phase support',
          key: 'is_three_phase_supported',
          blockEdit: true,
          editInputType: 'Boolean',
        },
        {
          name: 'Full service slider in Ayrton',
          key: 'feature_access_config.ayrton_fs_slider',
          editInputType: 'Boolean',
        },
        {
          name: 'Full service control in Eos',
          key: 'feature_access_config.eos_fs_control',
          editInputType: 'Boolean',
        },

        isUsingNxtGeneration && {
          name: 'kWh per battery module',
          key: 'kwh_per_battery_module',
          editInputType: 'Number',
          numberStep: 0.01,
        },
        {
          name: 'Threshold for considering HPS as "on"',
          key: 'is_hps_on_threshold_kw',
          unit: 'kW',
          editInputType: 'Number',
          numberStep: 0.1,
        },
        isUsingNxtGeneration && {
          name: 'VRM installation id',
          key: 'generation_external_site_id',
          editInputType: 'String',
        },
        isUsingNxtGeneration && {
          name: 'VRM portal id',
          key: 'generation_external_gateway_id',
          editInputType: 'String',
          message: 'Please remember to re-confirm the MPPT instance IDs when changing this property.',
        },
        // Telegram
        {
          name: 'Telegram response path for token delivery',
          key: 'telegram_response_path_token',
          editInputType: 'String',
        },
        {
          name: 'Telegram response path for autopilot command delivery',
          key: 'telegram_response_path_autopilot',
          editInputType: 'String',
        },
        {
          name: 'Telegram internal group chat ID',
          key: 'internal_telegram_group_chat_id',
          editInputType: 'String',
        },
        {
          name: 'Telegram internal group thread ID',
          key: 'internal_telegram_group_thread_id',
          editInputType: 'String',
        },
        {
          name: 'Telegram internal logbook chat ID',
          key: 'telegram_config.internal_logbook_chat_id',
          editInputType: 'String',
        },
        {
          name: 'Telegram internal logbook topic ID',
          key: 'telegram_config.internal_logbook_topic_id',
          editInputType: 'String',
        },
        {
          name: 'Telegram internal logbook is enabled',
          key: 'telegram_config.internal_logbook_is_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Walkaround id',
          key: 'walkthrough_external_id',
          editInputType: 'String',
        },
        {
          name: 'Is hidden from reporting',
          key: 'is_hidden_from_reporting',
          editInputType: 'Boolean',
        },
        {
          name: 'Telegram "energised" notification enabled',
          key: 'is_energised_notification_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Telegram "FS on" notification enabled',
          key: 'is_fs_on_notification_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Telegram "metering hardware online" notification enabled',
          key: 'is_metering_hardware_online_notification_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Telegram "tariff change" notification enabled',
          key: 'is_tariff_change_notification_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Telegram "upcoming FS control" rule notification enabled',
          key: 'is_upcoming_fs_control_rule_notification_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Telegram "FS control rule change" notification enabled',
          key: 'is_fs_control_rule_change_notification_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Telegram "clean panels" notification enabled',
          key: 'is_panel_cleaning_notification_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Automatic meter install enabled',
          key: 'is_automatic_meter_install_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Automatic payout generation enabled',
          key: 'is_automatic_payout_generation_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Automatic meter energy consumption data sync enabled',
          key: 'is_automatic_meter_energy_consumption_data_sync_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'Automatic gateway connectivity tracking enabled',
          key: 'is_dcu_connectivity_tracking_enabled',
          editInputType: 'Boolean',
        },
        {
          name: 'An issue will be created after a meter has not consumed for N days',
          key: 'meter_consumption_issue_threshold_detection_days',
          editInputType: 'Number',
        },
        {
          name: 'An issue will be created after a meter has not communicated for N days',
          key: 'meter_communication_issue_threshold_detection_days',
          editInputType: 'Number',
        },

        {
          name: 'A connection will be marked as lifeline if it uses less than N kWh',
          key: 'lifeline_connection_kwh_threshold',
          editInputType: 'Number',
        },
        {
          name: 'Connections will be marked as lifeline on rolling basis for N days',
          key: 'lifeline_connection_days_threshold',
          editInputType: 'Number',
        },
        {
          name: 'Initial credit in kWh to be added to meters after commissioning',
          key: 'meter_commissioning_initial_credit_kwh',
          editInputType: 'Number',
        },
      ].filter(Boolean);
    });

    return {
      info,
      restRepo,
      getGridData,
      openGridEditModal,
      downloadPbgConnections,
      gridConfigItems,
      prettyDate,
    };
  },

  components: { LatLong, MapSquare, GridInfoItem },
};
</script>
