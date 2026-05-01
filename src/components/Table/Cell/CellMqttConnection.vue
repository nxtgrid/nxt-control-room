<template>
<span style="display: flex;">
  <mdi-icon
    v-if="mqttData"
    :class="[`text-${ !mqttData.hasConnection ? 'error' : !mqttData.hasReceivedLiveData ? 'highlight' : 'success' }` ]"
    :name="!mqttData.hasConnection || !mqttData.hasReceivedLiveData ? 'mdiAccessPointOff' : 'mdiAccessPoint'"
    :scale="20"
  />
</span>
</template>

<script>
export default {
  props: {
    data: {
      type: Object,
      required: true,
    },
    field: {
      type: String,
      required: true,
    },
    settings: {
      type: Object,
      required: true,
    },
  },

  computed: {
    mqttData() {
      const { generation_external_gateway_id } = this.data;
      const { mqttData } = this.settings;
      if(!generation_external_gateway_id) return;
      return mqttData[generation_external_gateway_id];
    },
  },
};
</script>
