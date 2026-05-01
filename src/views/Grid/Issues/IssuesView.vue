<template>
<nxt-table
  v-if="activeView === 'table'"
  title="Issues"
  :records-postfix="` / ${ totalNumberOfMeters } meters`"
  :tabs="tabs"
  :columns="columns"
  :pg-rest-options="pgRestOptionsIssues"
  :initial-variables="{
    sort: 'created_at',
    order: 'desc',
    filters: {
      issue_type: tabs.options[0].value,
      issue_status: 'OPEN',
    },
  }"
  :hidden-filters="{
    'meter.connection.customer.grid_id': grid_id,
  }"
>
  <template v-slot:header>
    <nxt-button
      icon-name="mdiEarth"
      icon-only
      @click="activeView = 'map'"
    />
  </template>
</nxt-table>
<map-clustered
  v-if="activeView === 'map'"
  :grid-id="grid_id"
  :entries="mapFilteredEntries"
  :generate-link-function="createMeterLink"
  :format-map="ISSUES_MAP"
  marker-type="issue"
>
  <nxt-button
    title="View in table"
    icon-name="mdiListBoxOutline"
    icon-only
    @click="activeView = 'table'"
  />
  <nxt-select
    v-model="mapFilterValue"
    :options="tabs.options"
    show-clear
  />
</map-clustered>
</template>

<script>
import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { ISSUES_MAP } from '@nxt/libraries/format-maps';
import { SUPABASE_QUERY_LIMIT } from '@nxt/libraries/constants';

import { NxtTable } from '@nxt/components';
import { NxtSelect } from '@nxt/components/form';
import MapClustered from '@/components/Maps/MapClustered.vue';

const inferPoleIssues = (issue, allIssues, allPoles, generateLinkFn) => {
  const { meter, issue_type } = issue;
  const { pole } = meter;
  if(!pole) return;
  return {
    ...pole,
    otherMeters: allPoles
      .find(({ external_reference }) => external_reference === pole.external_reference)
      .meters
      .filter(({ external_reference }) => external_reference !== meter.external_reference)
      .map(({ external_reference }) => {
        const issueOnSamePole = allIssues.find(({ meter }) => meter.external_reference === external_reference);
        const hasSameIssue = issueOnSamePole?.issue_type === issue_type;
        return {
          external_reference,
          hasSameIssue,
          link: hasSameIssue ? generateLinkFn(issueOnSamePole) : undefined,
        };
      })
    ,
  };
};

export default {
  setup() {
    const route = useRoute();
    useDashboardUiStore().addBreadCrumbs([ { label: 'Issues' } ]);

    const grid_id = parseInt(route.params.gridId);
    const createMeterLink = data => `/grid/${ grid_id }/meter/${ data.meter.id }`;

    const totalNumberOfMeters = ref(0);
    supabaseRepo.client
      .from('meters_with_account_and_statuses')
      .select('*', { count: 'exact', head: true })
      .match({ grid_id, is_hidden_from_reporting: false })
      .then(supabaseRepo.handleResponse)
      .then(({ count }) => {
        totalNumberOfMeters.value = count;
      })
    ;

    const pgRestOptionsIssues = {
      from: 'issues',
      select: `
        id,
        created_at,
        issue_type,
        issue_status,
        external_reference,
        meter:meter_id!inner(
          id,
          external_reference,
          kwh_credit_available,
          latitude,
          longitude,
          ...poles(
            location_geom
          ),
          connection:connections!inner(
            customer:customers!inner(
              grid_id,
              lives_primarily_in_the_community,
              account:accounts(
                full_name
              )
            )
          ),
          pole:poles(
            external_reference
          )
        )
      `,
      withDeleted: true,
    };

    const columns = [
      {
        field: 'created_at',
        header: 'Effective since',
        component: 'DateTime',
        sortable: true,
      },
      {
        field: 'meter.connection.customer.account.full_name',
        header: 'Customer',
        component: 'FormatText',
      },
      {
        field: 'meter.external_reference',
        header: 'Meter',
        createLink: createMeterLink,
      },
      {
        field: 'meter.kwh_credit_available',
        header: 'Credit (kWh)',
        sortable: true,
        hideWhen: (entries, variables) =>
          [ 'NO_COMMUNICATION', 'NO_CREDIT' ].includes(variables.filters.issue_type),
      },
      {
        field: 'issue_type',
        header: 'Issue Type',
        component: 'FormatText',
        hideWhen: (entries, variables) =>
          [ 'NO_COMMUNICATION', 'NO_CREDIT', 'NO_CONSUMPTION' ].includes(variables.filters.issue_type),
      },
      {
        field: 'issue_status',
        header: 'Status',
        component: 'FormatText',
        filterOptions: {
          type: 'select',
          placeholder: 'Select issue status',
          options: [
            {
              value: 'OPEN',
              label: 'Open',
            },
            {
              value: 'CLOSED',
              label: 'Closed',
            },
            {
              value: 'OVERRIDDEN',
              label: 'Overridden',
            },
          ],
          field: 'issue_status',
        },
      },
      {
        field: 'meter.connection.customer.lives_primarily_in_the_community',
        header: 'Customer outside community',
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

    const tabs = {
      field: 'issue_type',
      options: [
        {
          value: undefined,
          label: 'Any',
        },
        {
          value: 'NO_COMMUNICATION',
          label: 'No communication',
        },
        {
          value: 'METER_NOT_ACTIVATED',
          label: 'Meter not activated',
        },
        {
          value: 'TAMPER',
          label: 'Tamper',
        },
        {
          value: 'POWER_LIMIT_BREACHED',
          label: 'Power limit breached',
        },
        {
          value: 'OVER_VOLTAGE',
          label: 'Overvoltage',
        },
        {
          value: 'LOW_VOLTAGE',
          label: 'Low voltage',
        },
        {
          value: 'UNEXPECTED_POWER_LIMIT',
          label: 'Unexpected power limit',
        },
        {
          value: 'UNEXPECTED_METER_STATUS',
          label: 'Unexpected meter status',
        },
        {
          value: 'NO_CREDIT',
          label: 'No credit',
        },
        {
          value: 'NO_CONSUMPTION',
          label: 'No consumption',
        },
      ],
    };

    /**
     * Map
    **/

    const mapEntries = ref([]);
    const mapFilterValue = ref(tabs.options[0].value);
    const mapFilteredEntries = computed(() => {
      if(!mapFilterValue.value) return mapEntries.value;
      return mapEntries.value.filter(({ issue }) =>
        issue.issue_type === mapFilterValue.value);
    });

    const fetchMapEntries = async () => {
      // Get all poles for this grid so we can show common issues on a pole
      const poles = await supabaseRepo.client
        .from('poles')
        .select('external_reference, meters(external_reference)')
        .match({ grid_id })
        .then(supabaseRepo.handleResponse)
      ;

      return supabaseRepo.client
        .from(pgRestOptionsIssues.from)
        .select(pgRestOptionsIssues.select)
        .eq('meter.connection.customer.grid_id', grid_id)
        .eq('issue_status', 'OPEN')
        .limit(SUPABASE_QUERY_LIMIT)
        .then(supabaseRepo.handleResponse)
        .then(issues => issues
          // Make meter main entry and put other data in a sub-objects
          // so it plays nice with the meter map
          .map(issue => {
            const { meter, ...rest } = issue;
            return {
              ...meter,
              pole: inferPoleIssues(issue, issues, poles, createMeterLink),
              issue: { ...rest },
            };
          }))
        .then(entries => { mapEntries.value = entries; });
    };

    const activeView = ref('table');
    watch(activeView, view => {
      if(view === 'map' && !mapEntries.value.length) fetchMapEntries();
    }, { immediate: true });

    return {
      ISSUES_MAP,
      mapFilterValue,
      grid_id,
      totalNumberOfMeters,
      pgRestOptionsIssues,
      columns,
      tabs,
      createMeterLink,
      activeView,
      mapFilteredEntries,
    };
  },

  components: { NxtTable, NxtSelect, MapClustered },
};
</script>
