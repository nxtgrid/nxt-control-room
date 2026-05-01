<template>
<section class="card" style="max-width: 520px;">
  <header class="card-header">
    <h1 class="h2">
      Generate emergency topups
    </h1>
    <p>Once generated, the token will have to be punched in manually.</p>
    <p>Use with care: the amount is NOT tracked in the financial system.</p>
  </header>
  <div class="mt-1">
    <input
      id="meter-number"
      type="text"
      class="nxt-input"
      placeholder="Meter number"
      v-model="meterNumber"
    />
  </div>
  <div class="mt-1">
    <input
      id="kwh"
      type="number"
      class="nxt-input"
      placeholder="kWh"
      v-model="kwh"
    />
  </div>
  <p
    class="mt-1"
    v-if="generatedToken"
  >
    <strong>Generated token:</strong> {{ generatedToken }}
  </p>
  <footer class="card-footer">
    <nxt-button
      size="small"
      @click="generateToken"
    >
      Generate token
    </nxt-button>
    <nxt-button
      v-if="generatedToken"
      size="small"
      @click="deliverToken"
    >
      Send token
    </nxt-button>
  </footer>
</section>
</template>

<script>
import { ref } from 'vue';
import { useToast } from 'vue-toastification';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { restRepo } from '@/repo/restRepo';

export default {
  setup() {
    const toast = useToast();
    const uiStore = useDashboardUiStore();
    uiStore.addBreadCrumbs([ { label: 'Emergency tokens' } ]);

    const meterNumber = ref('');
    const kwh = ref(0);
    const generatedToken = ref();

    const generateToken = () => restRepo
      .generateTokenFor(meterNumber.value, {
        meter_interaction_type: 'TOP_UP',
        transactive_kwh: kwh.value,
      })
      .then(({ token }) => generatedToken.value = token)
      .catch(err => {
        const title = 'Error sending token';
        console.error(title, err);
        toast.error(`${ title }: ${ err.message }`);
      })
    ;

    const deliverToken = () => restRepo
      .deliverTokenTo(meterNumber.value, generatedToken.value)
      .then(() => {
        toast.success('Successfully sent the token for delivery');
        generatedToken.value = undefined;
        kwh.value = undefined;
      })
      .catch(err => {
        const title = 'Error sending token';
        console.error(title, err);
        toast.error(`${ title }: ${ err.message }`);
      })
    ;

    return { meterNumber, kwh, generateToken, deliverToken, generatedToken };
  },
};
</script>
