<template>
<div class="grid-3 mb-2">
  <section class="card grid-3__2-columns">
    <header class="card-header">
      <h1 class="h2">
        Retry a token
      </h1>
      <p>When a token has failed delivery, this tool can be used to retry sending it to the meter.</p>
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
        id="token"
        type="text"
        class="nxt-input"
        placeholder="Token"
        v-model="token"
      />
    </div>
    <footer class="card-footer">
      <nxt-button
        size="small"
        @click="sendToken"
      >
        Send token
      </nxt-button>
    </footer>
  </section>
</div>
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
    const token = ref('');

    const sendToken = () => {
      restRepo
        .deliverTokenTo(meterNumber.value, token.value)
        .then(() => {
          toast.success('Successfully sent the token for delivery');
        })
        .catch(err => {
          const title = 'Error sending token';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        });
    };

    return { meterNumber, token, sendToken };
  },
};
</script>
