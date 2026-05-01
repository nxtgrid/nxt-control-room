<template>
<div class="batteries">
  <svg-battery
    class="battery-1"
    :charge="charge"
  />
  <svg-battery
    class="battery-2"
    :charge="charge"
  />
  <svg-battery
    class="battery-3"
    :charge="charge"
  />
</div>
</template>

<script>
import SvgBattery from './SvgBattery.vue';

export default {
  props: {
    charge: {
      type: Number,
      default: 0,
    },
  },

  components: {
    SvgBattery,
  },
};
</script>

<style lang="scss" scoped>
.batteries {
  position: absolute;
  bottom: 20px;
  display: flex;
  column-gap: 12px;
  width: 100%;
  justify-content: center;
}

.battery-1,
.battery-3 {
  display: none;
}

@media(min-width: 500px) {
  .battery-1 {
    display: block;
  }
}

@media(min-width: $ipad-vertical) {
  .battery-3 {
    display: block;
  }
}
</style>
