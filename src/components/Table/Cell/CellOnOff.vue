<template>
<span
  class="cell-on-off"
  :class="[ isOn ? 'cell-on-off--on' : 'cell-on-off--off' ]"
>
  {{ isOn ? 'On' : 'Off' }}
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
    isOn() {
      return this.data[this.field];
    },
  },
};
</script>

<style lang="scss">
.cell-on-off {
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
}
</style>
