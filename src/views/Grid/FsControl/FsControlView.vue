<template>
<template v-if="gridMeta">
  <fs-control-predictor
    v-if="gridMeta.feature_access_config.ayrton_fs_slider"
    :grid-id="gridMeta.id"
    :timezone="gridMeta.timezone"
    class="mb-2"
  />
  <div v-else class="grid-3 mb-2">
    <meter-task-batcher
      class="grid-3__2-columns"
      :is-fs-control="true"
    />
  </div>
</template>
<section
  v-if="iframeChartUrl"
  class="card grid-3__3-columns"
>
  <header class="card-header">
    <div class="pull-right">
      <period-picker-dialog
        :initial="{
          addToNowValue: 2,
          addToNowUnit: 'days',
          subtrValue: 4,
          subtrUnit: 'days',
        }"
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

<div class="mt-2">
  <nxt-table
    title="Rule executions"
    :columns="ruleColumns"
    :row-link-generator="createLink"
    :pg-rest-options="pgRestOptionsRules"
    :initial-variables="{
      sort: 'created_at',
      order: 'desc',
    }"
    :hidden-filters="{
      'directive_batch.grid_id': gridId,
      'not': [ 'directive_batch.fs_command', 'is', null ],
    }"
  />
</div>

<section class="card card--with-table mt-3">
  <header class="card-header">
    <h2 class="h2">Audits of latest changes</h2>
  </header>
  <nxt-table
    provider="raw-data"
    :data-entries="audits"
    :columns="auditsColumns"
    :pagination="false"
    variant="in-card"
  />
</section>
</template>

<script>
import { ref, computed } from 'vue';
import dayjs from 'dayjs';
import { stringify } from 'qs';
import { useRoute } from 'vue-router';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useEntityStore } from '@/stores/entity';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { storeToRefs } from 'pinia';
import { useAccountStore } from '@nxt/libraries/api-connection';

import NxtTable from '@nxt/components/table/NxtTable.vue';
import { FsControlPredictor, PeriodPickerDialog } from '@nxt/components';
import MeterTaskBatcher from '@/components/MeterTaskBatcher/MeterTaskBatcher.vue';
import { round } from '@nxt/libraries/number-helpers';

const { VITE_GRAFANA_API_URL } = import.meta.env;

export default {
  setup() {
    useDashboardUiStore().addBreadCrumbs([ { label: 'Full Service Control' } ]);
    const route = useRoute();
    const accountStore = useAccountStore();
    const { gridMeta } = storeToRefs(useEntityStore());
    const { gridId } = route.params;

    const gridGenerationConfig = ref(null);
    const fetchGenerationConfig = async () => {
      const grid = await supabaseRepo.client
        .from('grids')
        .select('location_geom')
        .eq('id', gridId)
        .single()
        .then(supabaseRepo.handleResponse)
      ;

      const mppts = await supabaseRepo.client
        .from('mppts')
        .select('kw, azimuth, tilt, installed_at')
        .eq('grid_id', gridId)
        .is('deleted_at', null)
        .then(supabaseRepo.handleResponse)
      ;
      const numMppts = mppts.length;
      const totals = mppts.reduce((accObj, { kw, azimuth, tilt, installed_at }) => ({
        addedKw: accObj.addedKw + kw,
        addedAzimuth: accObj.addedAzimuth + azimuth,
        addedTilt: accObj.addedTilt + tilt,
        addedInstalledAt: accObj.addedInstalledAt + (new Date(installed_at)).valueOf(),

      }), {
        addedKw: 0,
        addedAzimuth: 0,
        addedTilt: 0,
        addedInstalledAt: 0,
      });

      gridGenerationConfig.value = {
        total_kw: round(2)(totals.addedKw),
        avg_azimuth: round(2)(totals.addedAzimuth / numMppts),
        avg_tilt: round(2)(totals.addedTilt / numMppts),
        avg_installed_at: new Date(totals.addedInstalledAt / numMppts).toISOString(),
        avg_latitude: round(5)(grid.location_geom.coordinates[1]),
        avg_longitude: round(5)(grid.location_geom.coordinates[0]),
      };
    };
    fetchGenerationConfig();


    /**
     * Chart
     */

    accountStore.checkGrafanaToken();

    const range = ref({
      from: null,
      to: null,
    });

    const iframeChartUrl = computed(() => {
      if (!gridMeta.value?.name ||
        !gridMeta.value?.generation_external_site_id ||
        !gridGenerationConfig?.value ||
        !accountStore.grafanaToken
      ) return null;

      const params = {
        theme: 'light',
        from: range.value.from,
        to: range.value.to,
        'var-grid_name': gridMeta.value.name,
        'var-lat': gridGenerationConfig.value.avg_latitude,
        'var-lon': gridGenerationConfig.value.avg_longitude,
        'var-pv_install_date': dayjs(gridGenerationConfig.value.avg_installed_at).format('YYYY-MM-DD'),
        'var-pv_power_peak': gridGenerationConfig.value.total_kw,
        'var-pv_tilt': gridGenerationConfig.value.avg_tilt,
        'var-pv_azimuth': gridGenerationConfig.value.avg_azimuth,
        'var-victron_id': gridMeta.value.generation_external_site_id,
        'auth_token': accountStore.grafanaToken,
        panelId: 20,
      };

      return VITE_GRAFANA_API_URL + '?' + stringify(params);
    });


    /**
     * Rules
    **/

    const createLink = data => `/grid/${ gridId }/full-service-control/batch-execution/${ data.id }/`;

    const pgRestOptionsRules = {
      from: 'directive_batch_executions',
      select: `
        id,
        created_at,
        successful_count,
        processed_count,
        total_count,
        directive_batch:directive_batch_id!inner(
          fs_command,
          author:accounts(
            full_name
          )
        )
      `,
      withDeleted: true,
    };

    const ruleColumns = [
      {
        field: 'created_at',
        header: 'Created at',
        component: 'DateTime',
        sortable: true,
      },
      {
        field: 'directive_batch.fs_command',
        header: 'Command',
        component: 'FormatText',
      },
      {
        field: 'successful_count',
        header: 'Successful delivery',
        component: 'DeliveryPercentage',
        sortable: true,
      },
      {
        field: 'directive_batch.author.full_name',
        header: 'Author',
        sortable: false,
      },
    ];


    /**
     * Audits
    **/

    const audits = ref([]);
    supabaseRepo.client
      .from('audits')
      .select('id, created_at, message')
      .match({ grid_id: gridId, from_fs_command: true })
      .order('created_at', { ascending: false })
      .limit(20)
      .then(supabaseRepo.handleResponse)
      .then(_audits => { audits.value = _audits; })
    ;

    const auditsColumns = [
      {
        field: 'created_at',
        header: 'Date',
        component: 'DateTime',
      },
      {
        field: 'message',
        header: 'Message',
      },
    ];

    return {
      gridId,
      gridMeta,
      range,
      iframeChartUrl,
      pgRestOptionsRules,
      ruleColumns,
      createLink,
      audits,
      auditsColumns,
    };
  },

  components: {
    FsControlPredictor,
    MeterTaskBatcher,
    NxtTable,
    PeriodPickerDialog,
  },
};
</script>
