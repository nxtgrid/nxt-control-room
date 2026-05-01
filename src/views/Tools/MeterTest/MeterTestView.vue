<template>
<section class="card mb-2" v-if="meter">
  <header class="card-header">
    <h2 class="h2">Meter {{ meter.external_reference }}</h2>
  </header>
  <p class="p">
    <strong>Communication protocol:</strong>
    {{ meter.communication_protocol }}
  </p>
  <footer class="card-footer">
    <!-- <nxt-button
      size="small"
      icon-name="mdiMeterElectricOutline"
      @click="doTopUp"
    >
      Top-up
    </nxt-button>
    <nxt-button
      size="small"
      icon-name="mdiCashRemove"
      @click="doClearCredit"
    >
      Clear credit
    </nxt-button>
    <nxt-button
      size="small"
      icon-name="mdiShieldLockOpenOutline"
      @click="doClearTamper"
    >
      Clear tamper
    </nxt-button> -->
  </footer>
</section>

<!-- <meter-dir ectives-table
  v-if="meter?.communication_protocol === 'CALIN_LORAWAN'"
  :meter_id="meter.id"
  :meter-reference="meter.externalReference"
  :communication-protocol="meter.communication_protocol"
  :use-advanced="true"
/> -->
</template>

<script>
import { ref } from 'vue';
import { useToast } from 'vue-toastification';
import { useRoute } from 'vue-router';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';
// import { restRepo } from '@/repo/restRepo';

export default {
  setup() {
    const route = useRoute();
    const toast = useToast();
    const uiStore = useDashboardUiStore();
    uiStore.addBreadCrumbs([ { label: 'Meter testing', path: '/tools/meter-testing/' } ]);

    const { meterId } = route.params;
    const meter = ref();

    const fetchMeterData = () => supabaseRepo.client
      .from('meters')
      .select(`
        id,
        external_reference,
        communication_protocol
      `)
      .eq('id', meterId)
      .maybeSingle()
      .then(supabaseRepo.handleResponse)
      .then(_meter => {
        meter.value = _meter;
        return _meter;
      })
    ;

    fetchMeterData().then(({ external_reference, communication_protocol }) => {
      uiStore.addBreadCrumbs([ { label: external_reference } ]);
      if(!communication_protocol === 'CALIN_LORAWAN') {
        toast.error('Only LoRaWAN meters are supported');
      }
    });

    // const doTopUp = () => {
    //   const confirmed = confirm('This will send top up the meter with 1 kWh. Are you sure? (A dir ective will be sent, it may take a while before credit is set to 0).');
    //   if(confirmed) {
    //     restRepo
    //       .createDir ective({
    //         meter_id: parseInt(meterId),
    //         dir ective_type: 'TOP_UP_KWH',
    //         kwh: 1,
    //       })
    //     ;
    //   }
    // };

    // const doClearCredit = () => {
    //   const confirmed = confirm('Are you sure you want to clear this meter\'s credit? (A dir ective will be sent, it may take a while before credit is set to 0).');
    //   if(confirmed) {
    //     restRepo
    //       .createDir ective({
    //         meter_id: parseInt(meterId),
    //         dir ective_type: 'CLEAR_CREDIT',
    //       })
    //     ;
    //   }
    // };

    // const doClearTamper = () => {
    //   const confirmed = confirm('Are you sure you want to clear this meter\'s tamper?');
    //   if(confirmed) {
    //     restRepo
    //       .createDir ective({
    //         meter_id: parseInt(meterId),
    //         dir ective_type: 'CLEAR_TAMPER',
    //       })
    //     ;
    //   }
    // };

    return { meter /* doTopUp, doClearCredit, doClearTamper */ };
  },

  // components: { MeterDir ectivesTable },
};
</script>
