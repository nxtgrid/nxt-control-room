<template>
<div ref="scrollComponent" class="device-log mt-1">
  <div
    v-for="log in logs"
    :key="log.id"
    class="device-log__row"
  >
    <p class="device-log__date">{{ prettyDate(log.created_at) }}</p>
    <p class="device-log__message" @click="openLog(log)">{{ log.message }}</p>
  </div>
</div>
<device-log-detail :log-data="logDetailData" @close="logDetailData = undefined;" />
</template>

<script>
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useEntityStore } from '@/stores/entity';
import { prettyLocalizedDateTime } from '@nxt/libraries/date-helpers';
import { useDebounceFn } from '@vueuse/core';
import { onBeforeUnmount, onMounted, onUnmounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import DeviceLogDetail from './DeviceLogDetail.vue';
import { useRealtime } from '@nxt/libraries/api-connection';

export default {
  setup() {
    const route = useRoute();
    const { deviceId } = route.params;

    const logs = ref([]);
    let page = 1;
    const PAGE_SIZE = 25;
    const isLoadingLogs = ref(true);

    const fetchLogs = () => {
      isLoadingLogs.value = true;
      supabaseRepo.client
        .from('device_logs')
        .select('id, created_at, message')
        .eq('device_id', deviceId)
        .range((page - 1) * PAGE_SIZE, (page * PAGE_SIZE) - 1)
        .order('created_at', { ascending: false })
        .then(supabaseRepo.handleResponse)
        .then(_logs => {
          logs.value = [ ...logs.value, ..._logs ];
          isLoadingLogs.value = false;
        });
    };
    fetchLogs();

    const timezone = useEntityStore().gridMeta?.timezone;
    const prettyDate = prettyLocalizedDateTime(timezone);

    const logDetailData = ref();
    const openLog = log => {
      logDetailData.value = log;
    };


    /**
     * Infinite scroll
    **/

    const scrollComponent = ref();

    const loadMoreLogs = () => {
      page+=1;
      fetchLogs();
    };

    const handleScroll = useDebounceFn(() => {
      if(isLoadingLogs.value) return;
      const el = scrollComponent.value;
      if (el.getBoundingClientRect().bottom < window.innerHeight) {
        loadMoreLogs();
      }
    }, 100);

    onMounted(() => {
      window.addEventListener('scroll', handleScroll);
    });

    onUnmounted(() => {
      window.removeEventListener('scroll', handleScroll);
    });

    /**
     * Realtime
    **/

    const channelUnsubscribe = useRealtime().addChannel(sbClient => {
      const channel = sbClient.channel('ayrton_device_log');

      channel.on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'device_logs',
        filter: `device_id=eq.${ deviceId }`,
      }, ({ new: _new }) => {
        logs.value = [ _new, ...logs.value ];
      });

      return channel;
    });

    onBeforeUnmount(channelUnsubscribe);

    return { logs, prettyDate, logDetailData, openLog, scrollComponent };
  },

  components: { DeviceLogDetail },
};
</script>

<style lang="scss">
.device-log {
  background-color: $nxt-color-blue-lighter;
  padding: 1rem 16px;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  font-weight: 700;
  display: flex;
  flex-direction: column;
  row-gap: 1rem;
  font-size: 0.875rem;
  box-shadow: $sh1;

  &__row {
    display: flex;
    column-gap: 32px;
    overflow: hidden;
  }

  &__date {
    color: $nxt-color-white;
  }

  &__message {
    @include clamp();
    word-break: break-all;
    color: $nxt-color-blue-light;
    cursor: pointer;

    @media (hover: hover) {
      &:hover {
        color: $nxt-color-white;
      }
    }
  }
}
</style>
