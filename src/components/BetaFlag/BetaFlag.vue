<template>
<div
  v-if="type === 'beta'"
  class="betaflag"
>
  <p class="betaflag__flag">
    🚧 Beta 🚧
  </p>
</div>
<div
  v-if="type === 'test'"
  class="betaflag"
>
  <p class="betaflag__flag betaflag__flag--test">
    ⚠️ Test ⚠️
  </p>
</div>
</template>

<script>
export default {
  props: {
    type: {
      type: String,
      default: 'beta',
    },
  },
};
</script>

<style lang="scss">
.betaflag {
  position: absolute;
  right: 0;
  top: 0;
  width: 88px;
  height: 88px;
  overflow: hidden;
  z-index: 2;

  &__flag {
    position: absolute;
    padding: 2px 0;
    background-color: orange;
    color: white;
    width: 122px;
    text-align: center;
    transform-origin: 0 0;
    transform: rotate(45deg);
    left: 18px;
    top: -16px;

    &--test {
      background: red;
    }
  }
}
</style>
