<template>
<transition name="slide-left">
  <div v-if="logData" class="device-log-detail">
    <nxt-button
      icon-only
      icon-name="mdiClose"
      variant="white"
      @click="$emit('close')"
      class="device-log-detail__close"
    />
    <div class="device-log-detail__inner">
      <pre class="device-log-detail__pre"><code>{{ formatted }}</code></pre>
    </div>
  </div>
</transition>
<transition name="fade-simple">
  <div
    v-if="logData"
    @click="$emit('close')"
    class="full-screen-cover device-log-cover"
  ></div>
</transition>
</template>

<script>
import { ref, watch } from 'vue';

export default {
  props: {
    logData: {
      type: Object,
    },
  },

  emits: [ 'close' ],

  setup(props) {
    const formatted = ref('');

    watch(() => props.logData, val => {
      if(val) {
        formatted.value = JSON.parse(val.message.trim(), undefined, 2);
      }
    });

    return { formatted };
  },
};
</script>

<style lang="scss">
.device-log-detail {
  position: fixed;
  top: 0;
  right: 0;
  height: 100%;
  width: 360px;
  border-top: $app-header-bar-height solid transparent;
  padding: 0.25rem 16px 1rem;
  background-color: $nxt-color-blue-lighter;
  z-index: $z-raised-over;
  box-shadow: -2px 0 8px rgba(#000, 0.25);

  display: flex;
  flex-direction: column;

  @media(min-width: $table-break) {
    width: 540px;
  }

  &__close {
    flex-shrink: 0;
    align-self: flex-end;
    margin-bottom: 0.25rem;
  }

  &__inner {
    @include no-scrollbars;
    flex-grow: 1;
    box-shadow: inset 0 0 10px rgba(#000, 0.25);
    overflow: auto;
    background-color: rgba(#000, 0.05);
    border-radius: 4px;
  }

  &__pre {
    color: $nxt-color-white;
    font-size: 0.875rem;
    display: block;
    margin: 0;
    padding: 1rem 16px;
  }
}

.device-log-cover {
  top: 0;
  left: 0;
  z-index: $z-raised;
}

.slide-left {
  &-enter-active,
  &-leave-active {
    transition: transform 600ms $ease--out-expo;
  }

  &-enter-from,
  &-leave-to {
    transform: translateX(100%);
  }
}
</style>
