<template>
<div class="grid-3 mb-2">
  <section class="card grid-3__2-columns">
    <header class="card-header">
      <h1 class="h2">
        Generate offline 'clear tamper tokens'
      </h1>
    </header>
    <div>
      <input
        type="file"
        :disabled="isProcessing"
        @change="onChange"
        accept=".csv"
      >
    </div>
    <div class="my-1">
      <p class="p">
        Token generation will take about 10 seconds per meter. So if you upload 100 meters, it will take 15mins. It's advised to insert small (~50) batches of meters at a time.
      </p>
      <br>
      <a
        :href="clearTamperTokensTemplateUrl"
        target="_blank"
        class="link-inline"
      >
        Here you can find an example of what the file should look like
      </a>
      <p
        v-if="error"
        class="mt-2 text-error text-bold"
      >
        Error: {{ error }}
      </p>
    </div>
  </section>
</div>
</template>

<script>
import { ref } from 'vue';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { restRepo } from '@/repo/restRepo';

export default {
  setup() {
    const uiStore = useDashboardUiStore();
    uiStore.addBreadCrumbs([ { label: 'Offline clear tamper tokens' } ]);

    const isProcessing = ref(false);
    const error = ref();

    const onChange = evt => {
      isProcessing.value = true;
      const formdata = new FormData();
      formdata.append('file', evt.target.files[0]);

      restRepo
        .generateOfflineClearTamperTokens(formdata)
        .catch(err => {
          error.value = err;
        })
        .finally(() => {
          isProcessing.value = false;
        })
      ;
    };

    const clearTamperTokensTemplateUrl = import.meta.env.VITE_CLEAR_TAMPER_TOKENS_TEMPLATE_URL;

    return { onChange, isProcessing, error, clearTamperTokensTemplateUrl };
  },
};
</script>
