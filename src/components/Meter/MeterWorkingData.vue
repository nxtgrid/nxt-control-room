<template>
<div class="grid-3">
  <section v-if="meterConsumptionUrl" class="card grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">Meter consumption</h2>
      <div class="pull-right">
        <period-picker-dialog
          initial="Last 90 days"
          max="today"
          @pick="val => range = val"
        />
      </div>
    </header>
    <iframe
      :src="meterConsumptionUrl"
      width="100%"
      height="300"
      frameborder="0"
    ></iframe>
  </section>

  <section class="card card--with-table grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">Latest top-ups</h2>
      <router-link
        :to="currentPath + 'top-ups/'"
        class="link-inline text-bold pull-right"
      >
        See all
      </router-link>
    </header>
    <topups-table
      :static-limit="3"
      :meter_id="meter.id"
      :grid_id="meter.connection.customer.grid.id"
    />
  </section>

  <section class="card card--with-table grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">Latest interactions</h2>
      <router-link
        :to="{ path: currentPath + 'interactions/' }"
        class="link-inline text-bold pull-right"
      >
        See all
      </router-link>
    </header>
    <meter-interactions-table
      :static-limit="3"
      :meter_id="meter.id"
      :use-advanced="true"
      @first-static-fetch="sendTestMessageIfPrudent"
    />
  </section>

  <section
    v-if="issues.length"
    class="card card--with-table grid-3__3-columns"
  >
    <header class="card-header">
      <h2 class="h2">Latest issues</h2>
      <router-link
        :to="currentPath + 'issues/'"
        class="link-inline text-bold pull-right"
      >
        See all
      </router-link>
    </header>
    <nxt-table
      provider="raw-data"
      :data-entries="issues"
      :columns="issuesColumns"
      variant="in-card"
      :pagination="false"
    />
  </section>
</div>
</template>

<script>
import { computed, ref } from 'vue';
import { stringify } from 'qs';
import { useAccountStore } from '@nxt/libraries/api-connection';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { restRepo } from '@/repo/restRepo';

import { NxtTable } from '@nxt/components';
import { TopupsTable, MeterInteractionsTable } from '@nxt/components/tables';
import { PeriodPickerDialog } from '@nxt/components';

const { VITE_GRAFANA_API_URL } = import.meta.env;

export default {
  props: {
    meter: {
      type: Object,
      required: true,
    },
    isLorawan: {
      type: Boolean,
      default: false,
    },
  },

  setup(props) {
    const accountStore = useAccountStore();
    const meter_id = props.meter.id;
    const currentPath = computed(() =>
      `/grid/${ props.meter.connection.customer.grid.id }/meter/${ meter_id }/`);


    /**
     * Consumption chart
    **/

    const range = ref({
      from: null,
      to: null,
    });

    accountStore.checkGrafanaToken();

    const meterConsumptionUrl = computed(() => {
      if(!accountStore.grafanaToken) return null;
      const params = {
        theme: 'light',
        // orgId: 1,
        from: range.value.from,
        to: range.value.to,
        'var-meter_id': meter_id,
        'auth_token': accountStore.grafanaToken,
        panelId: 24,
      };

      return VITE_GRAFANA_API_URL + '?' + stringify(params);
    });

    const sendTestMessageIfPrudent = fetchedInteractions => {
      const hasNonePending = !fetchedInteractions
        .map(({ meter_interaction_status }) => meter_interaction_status)
        .some(status => [ 'DEFERRED', 'SUSPENDED', 'QUEUED', 'PROCESSING' ].includes(status))
      ;
      if(hasNonePending) restRepo
        .createMeterInteraction({
          meter_id: parseInt(meter_id),
          meter_interaction_type: 'READ_CREDIT',
        })
      ;
    };


    /**
     * Issues
    **/

    const issues = ref([]);
    const fetchIssues = () => {
      supabaseRepo.client
        .from('issues')
        .select(`
          id,
          started_at,
          issue_type,
          issue_status,
          external_reference
        `)
        .match({ meter_id })
        .order('created_at', { ascending: false })
        .limit(3)
        .then(supabaseRepo.handleResponse)
        .then(_issues => { issues.value = _issues; })
      ;
    };
    fetchIssues();

    const issuesColumns = [
      {
        field: 'started_at',
        header: 'Date',
        component: 'DateTime',
      },
      {
        field: 'issue_type',
        header: 'Issue Type',
        component: 'FormatText',
      },
      {
        field: 'issue_status',
        header: 'Status',
        component: 'FormatText',
      },
      {
        field: 'external_reference',
        header: 'Jira',
        component: 'ExternalLink',
        linkType: 'JIRA',
        hideWhenAllNil: true,
      },
    ];

    return {
      currentPath,
      meterConsumptionUrl,
      range,
      sendTestMessageIfPrudent,
      issues,
      issuesColumns,
    };
  },

  components: { NxtTable, TopupsTable, MeterInteractionsTable, PeriodPickerDialog },
};
</script>
