<template>
<div class="cell-icons">
  <div
    v-for="({ name, message }, index) in icons"
    :key="index"
    v-tooltip.left="message"
    @click.stop
    class="cell-icon"
  >
    <mdi-icon :name="name" />
  </div>
</div>
</template>

<script>
import { path } from 'ramda';
import { NxtTooltip } from '@nxt/directives';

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
    icons() {
      return [
        {
          paths: [ 'directive_watchdog_session_id' ],
          name: 'mdiDog',
          message: 'Created by Watchdog',
        },
        {
          paths: [ 'directive_batch_execution_id', 'batch_execution_id' ],
          name: 'mdiBookClockOutline',
          message: 'Created by a scheduled event',
        },
        {
          paths: [ 'meter_commissioning_id' ],
          name: 'mdiWrenchCogOutline',
          message: 'Part of commissioning checks',
        },
        {
          paths: [
            'is_hidden_from_reporting',
            'customer.is_hidden_from_reporting',
            'connection.customer.is_hidden_from_reporting',
          ],
          name: 'mdiEyeOffOutline',
          message: 'Hidden from reporting',
        },
        {
          paths:[ 'is_manual_mode_on' ],
          name: 'mdiHandWaveOutline',
          message: 'Meter is in manual mode',
        },
        {
          paths:[ 'is_test_mode_on' ],
          name: 'mdiTestTube',
          message: 'Meter is in test mode',
        },
      ]
      // Check for each path if it exists on the row data
      // and show the corresponding icon if it does
        .filter(({ paths }) =>
          paths.some(_path =>
            path(_path.split('.'), this.data)));
    },
  },

  directives: {
    tooltip: NxtTooltip,
  },
};
</script>

<style lang="scss">
.cell-icons {
  display: flex;
  column-gap: 4px;
}

.cell-icon {
  display: flex;
  color: $nxt-color-blue-highlight;
}
</style>
