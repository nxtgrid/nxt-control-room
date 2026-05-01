<template>
<div
  v-if="alert"
  class="card grid-3__3-columns "
  :class="`card--${ alert.severity }`"
>
  <div class="grid-warning">
    <mdi-icon name="mdiAlertOutline" />
    <p class="p text-bold">
      {{ alert.title }}
    </p>
  </div>
  <p class="p text-small text-center mt-0-half">
    {{ alert.message }}
  </p>
</div>
</template>

<script>
export default {
  props: {
    gridStatus: {
      type: Object,
      required: true,
    },
    gridGateways: {
      type: Array,
      required: true,
    },
  },

  computed: {
    gatewayStatus() {
      const total = this.gridGateways.length;
      const online = this.gridGateways.filter(({ is_online }) => is_online === true).length;
      if(!total | online === total) return;
      if(!online) return 'NONE';
      return `${ online }/${ total }`;
    },

    alert() {
      if(this.gridStatus.is_hps_on === false) return {
        title: 'Grid is down',
        message: 'Consumption is lower than the configured threshold.',
        severity: 'error',
      };

      if(this.gatewayStatus === 'NONE') return {
        title: 'Unable to monitor meters remotely at this moment.',
        message: 'Meters providing power normally, and tokens can be punched in via Customer Interface Units (CIUs) as usual.',
        severity: 'warn',
      };

      // if(this.gridStatus.are_all_dc us_under_high_load_threshold === false) return {
      //   title: 'Gateways are currently handling a lot of tasks',
      //   message: 'New tasks may take 30 minutes or more to execute. Please try not to add more loads to the gateways if possible.',
      //   severity: 'warn',
      // };

      if(this.gatewayStatus) return {
        title: 'Some metering gateways are offline.',
        message: `Only ${ this.gatewayStatus } gateways are online. We may have limited capacity sending commands to meters.`,
        severity: 'warn',
      };

      if(this.gridStatus.is_cabin_meter_credit_depleting === true) return {
        title: 'Cabin credit is depleting (less than 50kWh)',
        message: 'Please topup the cabin meter',
        severity: 'warn',
      };

      return null;
    },
  },
};
</script>
