<template>
<div class="cell-delivery-wrapper">
  <span
    class="cell-delivery"
    :class="cellClass"
  >
    {{ displayPercentage }}
  </span>
  <mdi-icon
    v-if="isProcessing"
    name="mdiTimerSand"
    :scale="20"
  />
</div>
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
    deliveryProportion() {
      if(!this.data.total_count) return 0; // Don't divide by 0 🕳️
      return this.data.successful_count / this.data.total_count;
    },

    displayPercentage() {
      return Math.round(this.deliveryProportion * 100) + '%';
    },

    isProcessing() {
      if(this.data.processed_count > this.data.total_count) {
        console.warn(`Execution ${ this.data.id } has processed ${ this.data.processed_count } but the total was only ${ this.data.total_count }`);
      }
      return this.data.processed_count < this.data.total_count;
    },

    cellClass() {
      if(this.isProcessing) return 'cell-delivery--blue';
      if(this.deliveryProportion >= 0.5) return 'cell-delivery--green';
      return 'cell-delivery--red';
    },
  },
};
</script>

<style lang="scss">
.cell-delivery-wrapper {
  display: flex;
  align-items: center;

  svg {
    color: $nxt-color-blue-highlight;
  }
}

.cell-delivery {
  padding: 0.125rem 4px;
  border-radius: 2px;

  &--blue {
    color: $nxt-color-blue-highlight;
    background-color: rgba($nxt-color-blue-highlight, 0.15);
  }

  &--green {
    color: $nxt-color-success;
    background-color: rgba($nxt-color-success, 0.15);
  }

  &--red {
    color: $nxt-color-error;
    background-color: rgba($nxt-color-error, 0.15);
  }
}
</style>
