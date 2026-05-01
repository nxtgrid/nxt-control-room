<template>
<div class="battery">
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="58"
    height="46"
    viewBox="0 0 58 46"
    fill="none"
  >
    <path d="M53 10H5V40H53V10Z" stroke="black"/>
    <path
      d="M56 40H2V44H56V40Z"
      stroke="black"
      stroke-linejoin="round"
    />
    <path
      d="M56 6H2V10H56V6Z"
      stroke="black"
      stroke-linejoin="round"
    />
    <path
      d="M39 2V6H49V2H39Z"
      stroke="black"
      stroke-linejoin="round"
    />
    <path
      d="M9 2V6H19V2H9Z"
      stroke="black"
      stroke-linejoin="round"
    />
    <path
      d="M23 26L30 14V23H35L28 35V26H23Z"
      fill="white"
      stroke="black"
      stroke-linejoin="round"
    />
  </svg>
  <div class="battery__container">
    <div
      class="battery__charge"
      :class="dynamicClass"
      :style="{ height: `${ charge }%` }"
    ></div>
  </div>
</div>
</template>

<script>
export default {
  props: {
    charge: {
      type: Number,
      default: 0,
    },
  },

  computed: {
    dynamicClass() {
      const level = this.charge < 15 ? 'low' :
        this.charge < 50 ? 'medium' : 'high';
      return `battery__charge--${ level }`;
    },
  },
};
</script>

<style lang="scss" scoped>
.battery {
  position: relative;

  svg {
    position: relative;
    z-index: 1;
  }

  &__container {
    position: absolute;
    top: 22%;
    left: 8%;
    width: 84%;
    height: 56%;
  }

  &__charge {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;

    &--high {
      background-color: $nxt-color-success;
    }

    &--medium {
      background-color: $nxt-color-warn;
    }

    &--low {
      background-color: $nxt-color-error;
    }
  }
}
</style>
