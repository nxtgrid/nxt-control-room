<template>
<section class="card">
  <header class="card-header">
    <h2 class="h2">
      <template v-if="importStatus !== 'FAILED'">
        Installing
      </template>
      <template v-else>
        Installation failed
      </template>
    </h2>
  </header>
  <p
    v-if="importStatus !== 'FAILED'"
    class="p"
  >
    This meter is currently installing or waiting to be installed.
    <br>
    The installation process only runs if the grid is powered on and the gateway is online.
    <br>
    Once installation has started, the process could take up to 30 minutes.
  </p>
  <p
    v-else
    class="p"
  >
    Meter import failed. Please report this meter number to the NXT software team.
  </p>
</section>
</template>

<script>
import { useRealtime } from '@nxt/libraries/api-connection';
import { onBeforeUnmount, ref } from 'vue';

export default {
  props: {
    importData: {
      type: Object,
      required: true,
    },
  },

  emits: [ 'status-change' ],

  setup(props, ctx) {
    const importStatus = ref(props.importData?.status);

    if(props.importData) {
      const channelUnsubscribe = useRealtime().addChannel(sbClient => {
        const channel = sbClient.channel('ayrton_meter_import');
        channel.on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'metering_hardware_imports',
          filter: `id=eq.${ props.importData.id }`,
        }, () => {
          ctx.emit('status-change');
        });
        return channel;
      });

      onBeforeUnmount(channelUnsubscribe);
    }

    return { importStatus };
  },
};
</script>
