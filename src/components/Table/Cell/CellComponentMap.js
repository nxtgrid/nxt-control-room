import { defineAsyncComponent } from 'vue';

export const componentMap = {
  ComputedFee: defineAsyncComponent(() => import('./CellComputedFee.vue')),
  OnOff: defineAsyncComponent(() => import('./CellOnOff.vue')),
  MeteringStatus: defineAsyncComponent(() => import('./CellMeteringStatus.vue')),
  DeliveryPercentage: defineAsyncComponent(() => import('./CellDeliveryPercentage.vue')),
  SickGatewayLoadStatus: defineAsyncComponent(() => import('./CellSickGatewayLoadStatus.vue')),
  Mqtt: defineAsyncComponent(() => import('./CellMqtt.vue')),
  MqttConnection: defineAsyncComponent(() => import('./CellMqttConnection.vue')),
  Star: defineAsyncComponent(() => import('./CellStar.vue')),
  Icons: defineAsyncComponent(() => import('./CellIcons.vue')),
  ExternalLink: defineAsyncComponent(() => import('./CellExternalLink.vue')),
};
