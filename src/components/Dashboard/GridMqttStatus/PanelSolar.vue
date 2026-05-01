<template>
<div class="panels">
  <div class="panels-center">
    <svg-solar-panel class="panel panel-1" />
    <svg-solar-panel class="panel panel-2" />
    <svg-solar-panel class="panel panel-3" />
    <svg-solar-panel class="panel panel-4" />
  </div>
</div>
</template>

<script>
import SvgSolarPanel from './SvgSolarPanel.vue';

export default {
  components: { SvgSolarPanel },
};
</script>

<style lang="scss" scoped>
.panels {
  position: absolute;
  display: flex;
  width: 100%;
  height: 100%;
  justify-content: center;
  align-items: center;
}

.panels-center {
  position: relative;
}

.panel {
  position: absolute;
}

.panel-2 {
  left: -5px;
  top: -35px;
}

.panel-3 {
  // top: 15px;
  left: -40px;
}

.panel-1,
.panel-4 {
  display: none;
}

@media(min-width: 500px) {
  .panel-1 {
    display: block;
    top: -35px;
    left: -30px;
  }

  .panel-2 {
    left: 10px;
  }

  .panel-3 {
    left: -45px;
  }

  .panel-4 {
    display: block;
    left: -5px;
  }
}

// @media(min-width: $ipad-vertical) {}
</style>
