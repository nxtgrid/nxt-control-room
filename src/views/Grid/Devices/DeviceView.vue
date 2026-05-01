<template>
<section v-if="device" class="card">
  <header class="card-header">
    <h2 class="h2">
      Device {{ device.external_reference }}
      <template v-if="device.nickname">
        ({{ device.nickname }})
      </template>
    </h2>
  </header>
  <ul class="mini-cards">
    <li v-for="(value, key) in device.values" :key="key">
      <div class="mini-card">
        <dl class="mini-card__list">
          <dt>{{ key }}</dt>
          <dd class="text-fat">{{ value }}</dd>
        </dl>
      </div>
    </li>
  </ul>
</section>
<div
  v-else
  class="scc-card"
  style="height: 250px"
></div>
<device-log />
</template>

<script>
import { onBeforeUnmount, ref } from 'vue';
import { useRoute } from 'vue-router';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useRealtime } from '@nxt/libraries/api-connection';
import { useDashboardUiStore } from '@nxt/components/dashboard';

import DeviceLog from '@/components/DeviceLog/DeviceLog.vue';

export default {
  setup() {
    const route = useRoute();
    const uiStore = useDashboardUiStore();
    const { gridId, deviceId } = route.params;

    uiStore.addBreadCrumbs([ { label: 'Devices', path: `/grid/${ gridId }/devices/` } ]);

    const device = ref();
    const fetchDeviceData = () => supabaseRepo.client
      .from('devices')
      .select(`
        id,
        external_reference,
        nickname,
        values,
        device_type:device_types(
          name
        )
      `)
      .eq('id', deviceId)
      .maybeSingle()
      .then(supabaseRepo.handleResponse)
      .then(_device => { device.value = _device; })
    ;
    fetchDeviceData().then(() => {
      const label = device.value.external_reference;
      uiStore.addBreadCrumbs([ { label } ]);
      uiStore.setPageTitle(`Device ${ label }`);
    });

    const channelUnsubscribe = useRealtime().addChannel(sbClient => {
      const channel = sbClient.channel('ayrton_device');

      channel.on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'devices',
        filter: `id=eq.${ deviceId }`,
      }, fetchDeviceData);

      return channel;
    });


    onBeforeUnmount(channelUnsubscribe);

    return { device };
  },

  components: { DeviceLog },
};
</script>
