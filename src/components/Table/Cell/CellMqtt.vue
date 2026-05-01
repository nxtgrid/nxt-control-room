<template>
<template v-if="mqttDataForField">
  {{ mqttDataForField.value + unit }}
</template>
<template v-else>-</template>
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

    mqttDataForField() {
      return this.mqttData?.[this.field];
    },

    unit() {
      return this.field === 'batteryState' ? '%' : ' W';
    },
  },
};
</script>
