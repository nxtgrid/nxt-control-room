<template>
<h2 class="h2 mb-1">
  Meter interactions queue ({{ interactions.length }})
</h2>

<table class="infinite-list">
  <thead>
    <tr class="infinite-list__item text-bold">
      <th>Created</th>
      <th>Interaction ID</th>
      <th>Command</th>
      <th>Meter number</th>
      <th>Gateway</th>
      <th>Status</th>
    </tr>
  </thead>
  <tbody>
    <tr
      v-for="interaction in interactions"
      :key="interaction.id"
      class="infinite-list__item"
    >
      <td>
        <span class="infinite-list__item__header">Last updated</span>
        {{ prettyDate(interaction.updated_at) }}
      </td>
      <td>
        <span class="infinite-list__item__header">Interaction ID</span>
        {{ interaction.id }}
      </td>
      <td>
        <span class="infinite-list__item__header">Command</span>
        {{ METER_INTERACTIONS_MAP[interaction.meter_interaction_type]?.title ?? interaction.meter_interaction_type }}
      </td>
      <td>
        <span class="infinite-list__item__header">Meter number</span>
        {{ interaction.meter_external_reference }}
      </td>
      <td>
        <span class="infinite-list__item__header">Gateway</span>
        {{ interaction.gateway_external_reference }}
      </td>
      <td>
        <span class="infinite-list__item__header">Status</span>
        {{ interaction.meter_interaction_status }}
      </td>
    </tr>
  </tbody>
</table>
</template>

<script>
import io from 'socket.io-client';
import { adjust, mergeDeepLeft } from 'ramda';
import { ref, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { useEntityStore } from '@/stores/entity';
import { prettyLocalizedDateTime } from '@nxt/libraries/date-helpers';
import { METER_INTERACTIONS_MAP } from '@nxt/libraries/format-maps';
import { SUPABASE_QUERY_LIMIT } from '@nxt/libraries/constants';


export default {
  setup() {
    const route = useRoute();
    const { gridId } = route.params;
    useDashboardUiStore().addBreadCrumbs([ { label: 'Hardware', path: `/grid/${ gridId }/hardware` }, { label: 'Meter interaction queue' } ]);

    const timezone = useEntityStore().gridMeta?.timezone;
    const prettyDate = prettyLocalizedDateTime(timezone);

    const interactions = ref([]);

    const fetchPendingInteractions = supabaseRepo.client
      .from('meter_interactions')
      .select(`
        id,
        updated_at,
        meter_interaction_type,
        meter_interaction_status,
        meter:meters!inner(
          external_reference,
          gateway:dcus(
            external_reference
          ),
          connection:connections!inner(
            customer:customers!inner(
              grid_id
            )
          )
        )
      `)
      .eq('meter.connection.customer.grid_id', gridId)
      .in('meter_interaction_status', [ 'PROCESSING', 'QUEUED', 'DEFERRED' ])
      .order('updated_at', { ascending: false })
      .limit(SUPABASE_QUERY_LIMIT)
      .then(supabaseRepo.handleResponse)
      .then(_interactions => {
        interactions.value = _interactions.map(interaction => ({
          id: interaction.id,
          updated_at: interaction.updated_at,
          meter_interaction_type: interaction.meter_interaction_type,
          meter_interaction_status: interaction.meter_interaction_status,
          meter_external_reference: interaction.meter.external_reference,
          gateway_external_reference: interaction.meter.gateway?.external_reference,
        }));
      })
    ;

    // {
    //   id: 2669526
    //   updated_at: "2026-02-06T16:11:28.656629+00:00"
    //   meter_interaction_status: "QUEUED"
    //   meter_interaction_type: "READ_CREDIT"
    //   meter_external_reference: "47001765529"
    //   gateway_external_reference: "862210006"
    // }

    let socket;

    const initializeSocket = () => {
      // socket = io('http://localhost:80', { path: '/socket.io' });
      socket = io(import.meta.env.VITE_SOCKET_URL, { path: import.meta.env.VITE_SOCKET_PATH });

      socket.on('connect', () => {
        socket.emit('join', { grid_id: gridId });
      });

      socket.on('meter-interaction', ({ operation, data }) => {
        console.info(operation, data);
        if(operation === 'CREATE') {
          interactions.value = [ data, ...interactions.value ];
        }
        if(operation === 'UPDATE') {
          const _index = interactions.value.findIndex(({ id }) => id === data.id);
          if (_index === -1) return;
          interactions.value = adjust(_index, mergeDeepLeft(data), interactions.value);
        }
      });
    };

    fetchPendingInteractions.then(initializeSocket);

    onBeforeUnmount(() => { socket?.disconnect(); });

    return {
      interactions,
      prettyDate,
      METER_INTERACTIONS_MAP,
    };
  },
};
</script>

<style lang="scss">
.infinite-list {
  width: 100%;
  text-align: left;
  border-collapse: separate;
  border-spacing: 0 0.5rem;

  tr {
    background-color: $nxt-color-white;
    box-shadow: 0 0 0 1px $nxt-color-background-light;

    &:not(:last-child) {
      margin-bottom: 1rem;
    }
  }

  td,
  th {
    padding: 0.5rem 8px;
  }

  &__item__header {
    display: none;
  }

  @media screen and (max-width: $table-break) {
    thead {
      display: none;
    }

    tr {
      display: block;
      padding: 0.5rem 8px;
    }

    td {
      display: flex;
      width: 100%;
      align-items: center;
      justify-content: space-between;
      padding: 0;

      &:not(:first-child) {
        padding-top: 0.25rem;
      }

      &:not(:last-child) {
        padding-bottom: 0.25rem;
        border-bottom: thin solid rgba($nxt-color-blue, 0.1) !important;
      }
    }

    &__item__header {
      font-weight: 700;
      display: block;
    }
  }
}
</style>
