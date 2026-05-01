<template>
<div
  v-if="hasMadeFirstConnection || timedOut"
  class="grid-status"
  :class="{ 'grid-status--no-connection': !hasWorkingConnection }"
>
  <div
    v-if="gridMqttData"
    class="grid-status__indicator"
    :class="[ `text-${ !gridMqttData.hasConnection ? 'error' : !gridMqttData.hasReceivedLiveData ? 'highlight' : 'success' }` ]"
  >
    <mdi-icon :name="!gridMqttData.hasConnection || !gridMqttData.hasReceivedLiveData ? 'mdiAccessPointOff' : 'mdiAccessPoint'" />
    <p
      v-if="prettyLastConnectionDate && (!gridMqttData.hasConnection || !gridMqttData.hasReceivedLiveData)"
      class="text-tiny text-bold"
    >
      since {{ prettyLastConnectionDate }}
    </p>
  </div>
  <div class="grid-status__block">
    <div class="grid-status__graphic">
      <panel-village />
    </div>
    <div class="grid-status__text">
      <p>
        Power consumption:
      </p>
      <p>
        {{ hasMadeFirstConnection ? gridMqttData.powerConsumption?.value : '-' }} W
      </p>
    </div>
  </div>
  <div class="grid-status__block">
    <p class="grid-status__title">
      Lithium storage:<br> {{ gridInfo.kwh ?? '-' }} kWh
    </p>
    <div class="grid-status__graphic">
      <panel-batteries :charge="gridMqttData?.batteryState?.value" />
      <antsy-tubes
        class="grid-status__tubes-l"
        :has-connection="hasWorkingConnection"
      />
      <antsy-tubes
        class="grid-status__tubes-r"
        :has-connection="hasWorkingConnection"
      />
    </div>
    <div class="grid-status__text">
      <p>
        Battery charge:
      </p>
      <p>
        {{ hasMadeFirstConnection ? gridMqttData.batteryState?.value: '-' }} %
      </p>
    </div>
  </div>
  <div class="grid-status__block">
    <p class="grid-status__title">
      Solar PV:<br> {{ gridInfo.kwp ?? '-' }} kWp
    </p>
    <div class="grid-status__graphic">
      <panel-solar />
    </div>
    <div class="grid-status__text">
      <p>
        Solar yield:
      </p>
      <p>
        {{ hasMadeFirstConnection ? gridMqttData.solarYield?.value: '-' }} W
      </p>
    </div>
  </div>
</div>
<div v-else class="scc scc-card"></div>
</template>

<script>
import { ref, computed } from 'vue';
import { useMqtt } from '@nxt/composables/useMqtt';
import { onBeforeUnmount } from 'vue';
import { prettyLocalizedDateTime } from '@nxt/libraries/date-helpers';

import PanelVillage from './PanelVillage.vue';
import PanelBatteries from './PanelBatteries.vue';
import PanelSolar from './PanelSolar.vue';
import AntsyTubes from './AntsyTubes.vue';
import { supabaseRepo } from '@/repo/supabaseRepo';

export default {
  props: {
    gridMeta: {
      type: Object,
      required: true,
    },
  },

  setup(props) {
    const { mqttData, subscribeGrid } = useMqtt();
    const mqttId = props.gridMeta.generation_external_gateway_id;
    const mqttClient = subscribeGrid(mqttId);
    const gridMqttData = computed(() => mqttData[mqttId]);
    const hasMadeFirstConnection = computed(() =>
      (gridMqttData.value ? Object.keys(gridMqttData.value).length : 0) > 1);
    const hasWorkingConnection = computed(() => hasMadeFirstConnection.value && gridMqttData.value?.hasConnection);
    const timedOut = ref(false);

    setTimeout(() => {
      timedOut.value = true;
    }, 3000);

    onBeforeUnmount(mqttClient.destroy);

    const gridInfo = ref({});
    supabaseRepo.client
      .from('grids')
      .select('generation_gateway_last_seen_at, kwh, kwp')
      .eq('id', props.gridMeta.id)
      .maybeSingle()
      .then(supabaseRepo.handleResponse)
      .then(data => { gridInfo.value = data; })
    ;

    const prettyDate = prettyLocalizedDateTime(props.gridMeta.timezone);

    const prettyLastConnectionDate = computed(() => gridInfo.value?.generation_gateway_last_seen_at
      && prettyDate(gridInfo.value?.generation_gateway_last_seen_at));

    return { gridMqttData, hasMadeFirstConnection, hasWorkingConnection, timedOut, gridInfo, prettyLastConnectionDate };
  },

  components: {
    PanelVillage,
    PanelBatteries,
    PanelSolar,
    AntsyTubes,
  },
};
</script>

<style lang="scss">
.grid-status {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  column-gap: 8px;

  &__indicator {
    position: absolute;
    bottom: 0;
    right: 0;

    p {
      position: absolute;
      right: 0;
      bottom: -0.625rem;
      width: max-content;
    }
  }

  &__block {
    position: relative;
    padding-top: 1rem;
  }

  &__title {
    position: absolute;
    top: 0;
    width: 100%;
    font-size: 0.75rem;
  }

  &__graphic {
    position: relative;
    height: 120px;
    // box-shadow: 0 0 0 1px #f1f1f1;
  }

  &__tubes-l {
    right: 67%;
  }

  &__tubes-r {
    left: 67%;
  }

  &__text {
    margin-top: 1rem;
    font-size: 0.875rem;
  }

  &__title,
  &__text {
    font-weight: 100;
    text-align: center;
    line-height: 1.5;
  }

  @media(min-width: $ipad-vertical) {
    column-gap: 16px;

    &__block {
      padding-top: 0;
    }

    &__graphic {
      height: 200px;
    }

    &__tubes {
      left: calc(-40% - 8px);
    }

    &__title {
      font-size: 1rem;
    }

    &__text {
      font-size: 1.125rem;
    }
  }
}
</style>
