<template>
<section
  v-if="interactions.length"
  class="card card--with-table grid-3__3-columns"
>
  <header class="card-header">
    <h2 class="h2">
      {{ `Commissioning steps: ${ interactions.filter(mi => mi.meter_interaction_status === 'SUCCESSFUL').length }/${ interactions.length }` }}
    </h2>
  </header>
  <nxt-table
    provider="raw-data"
    :data-entries="interactions"
    :columns="interactionsColumns"
    :on-row-click="openDeliveryDetailsModal"
    variant="in-card"
    :pagination="false"
  />
</section>
</template>

<script>
import { ref, onBeforeUnmount, watch } from 'vue';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useRealtime } from '@nxt/libraries/api-connection';

import { NxtTable } from '@nxt/components';
import { useNxtModal } from '@nxt/components/NxtModal';
import { DeliveryDetailsModal } from '@nxt/components/modals';

export default {
  props: {
    meterId: {
      type: Number,
      required: true,
    },
    commissioningData: {
      type: Object,
      required: true,
    },
  },

  emits: [ 'status-change' ],

  setup(props, ctx) {
    const nxtModal = useNxtModal();

    const interactions = ref([]);
    const fetchInteractions = async () => {
      const query = supabaseRepo.client
        .from('meter_interactions')
        .select(`
          id,
          updated_at,
          meter_interaction_type,
          meter_interaction_status,
          token,
          delivery_failure_history
        `)
        .eq('meter_commissioning_id', props.commissioningData.id)
        .order('created_at')
      ;
      interactions.value = await query.then(supabaseRepo.handleResponse);
    };

    if(props.commissioningData) {
      fetchInteractions();

      const channelUnsubscribe = useRealtime().addChannel(sbClient => {
        const channel = sbClient.channel('ayrton_meter_commissioning');

        channel.on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'meter_commissionings',
          filter: `id=eq.${ props.commissioningData.id }`,
        }, () => {
          ctx.emit('status-change');
        });

        channel.on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'meter_interactions',
          filter: `meter_id=eq.${ props.meterId }`,
        }, fetchInteractions);

        return channel;
      });

      onBeforeUnmount(channelUnsubscribe);
    }

    const interactionsColumns = [
      {
        field: 'updated_at',
        header: 'Updated at',
        component: 'DateTime',
      },
      {
        field: 'meter_interaction_type',
        header: 'Type',
        component: 'FormatText',
      },
      {
        field: 'token',
        header: 'Token',
        component: 'TransformValue',
        transformer: 'splitEveryFourCharacters',
      },
      {
        field: 'meter_interaction_status',
        header: 'Status',
        component: 'FormatText',
      },
    ];

    watch(() => props.commissioningData?.id, newVal => {
      // Timeout because it takes a while for the new commissioning
      // and its interactions to be created.
      setTimeout(() => {
        fetchInteractions(newVal);
      }, 200);
    });

    /**
     * Interaction
    **/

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

    return { interactions, interactionsColumns, openDeliveryDetailsModal };
  },

  components: { NxtTable },
};
</script>
