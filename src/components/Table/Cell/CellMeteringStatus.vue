<template>
<span
  class="cell-metering-status"
  :class="`cell-metering-status--${ status.class }`"
>
  {{ status.text }}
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
    status() {
      const { gateways } = this.data;
      const total = gateways.length;
      const online = gateways.filter(({ is_online }) => is_online === true).length;
      if(!total | !online) return { class: 'off', text: 'Off' };
      const allOnline = online === total;

      return {
        class: allOnline ? 'on' : 'some',
        text: allOnline ? 'On' : `${ online }/${ total }`,
      };
    },
  },
};
</script>

<style lang="scss">
.cell-metering-status{
  padding: 0.25rem 8px;
  border-radius: 2px;

  &--on {
    color: $nxt-color-success;
    background-color: rgba($nxt-color-success, 0.15);
  }

  &--off {
    color: $nxt-color-error;
    background-color: rgba($nxt-color-error, 0.15);
  }

  &--some {
    color: $nxt-color-warn;
    background-color: rgba($nxt-color-warn, 0.25);
  }
}
</style>
