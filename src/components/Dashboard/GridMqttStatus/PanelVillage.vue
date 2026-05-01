<template>
<div class="village">
  <div class="village-center">
    <svg-house class="house house-1" />
    <svg-house class="house house-2" />
    <svg-house class="house house-3" />
    <svg-house class="house house-4" />
  </div>
</div>

</template>
<script>
import SvgHouse from './SvgHouse.vue';

export default {
  components: { SvgHouse },
};
</script>

<style lang="scss" scoped>
.village {
  position: absolute;
  display: flex;
  width: 100%;
  height: 100%;
  justify-content: center;
  align-items: center;
}

.village-center {
  position: relative;
  display: flex;
  justify-content: center;
  width: 100%;
}

.house {
  position: relative;
}

.house-1 {
  top: -15px;
}

.house-2 {
  top: 5px;
}

.house-3,
.house-4 {
  display: none;
}

@media(min-width: 620px) {
  .house-3 {
    display: block;
    top: -5px;
    margin-left: 10px;
  }
}

@media(min-width: $macbook-air) {
  .house-4 {
    display: block;
    top: -20px;
    margin-left: 10px;
  }
}
</style>
