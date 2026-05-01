<template>
<div class="load-status">
  <div class="load-status__bar">
    <div
      v-for="i in load.points"
      :key="i"
      class="load-point load-point--green"
      :class="[ 'load-point--' + (i <= 4 ? 'green' : i <= 10 ? 'yellow' : 'red') ]"
    ></div>
    <div
      v-for="i in (load.maxPoints - load.points)"
      :key="i"
      class="load-point load-point--faded"
    ></div>
    <p
      v-if="load.points >= load.maxPoints"
      class="load-point-danger"
    >!</p>
  </div>
  <p class="load-status__text text-small">
    {{ load.text }}
  </p>
</div>
</template>

<script>
const getTextForPercentage = percentage => {
  if(!percentage) return 'None';
  if(percentage < 89) return 'Low';
  if(percentage < 209) return 'Moderate';
  if(percentage < 399) return 'High';
  return 'Very high';
};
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
    load() {
      const { load, queue_buffer_length } = this.data;
      const maxLoad = 5 * queue_buffer_length;
      const points = Math.round((load > maxLoad ? maxLoad : load) / 10);
      const percentage = Math.round(load / queue_buffer_length * 100);
      const text = load > 0 ? `${ getTextForPercentage(percentage) } (${ load })` : 'None';

      return {
        maxPoints: Math.round(maxLoad / 10),
        points,
        text,
      };
    },
  },
};
</script>

<style lang="scss">
.load-status {
  display: flex;
  width: 230px;
  height: 1.125rem;
  align-items: center;

  &__bar {
    height: 100%;
    display: flex;
  }

  &__text {
    margin-left: 8px;
  }
}

.load-point {
  height: 100%;
  width: 2px;
  margin-right: 4px;

  &--faded {
    background-color: rgba($nxt-color-blue-focusring, 0.5);
  }

  &--green {
    background-color: $nxt-color-success;
  }

  &--yellow {
    background-color: $nxt-color-warn;
  }

  &--red {
    background-color: $nxt-color-error;
  }
}

.load-point-danger {
  color: $nxt-color-error;
  font-size: 1.125rem;
  line-height: 1;
  font-family: monospace;
}
</style>
