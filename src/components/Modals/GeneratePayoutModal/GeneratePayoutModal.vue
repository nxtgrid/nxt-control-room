<template>
<form @submit.prevent="doGenerate">
  <period-picker
    v-model:from="params.from"
    v-model:to="params.to"
    max="yesterday"
    on-single-row
  />
  <nxt-modal-save-cancel-footer :is-disabled="isGenerating" save-button-text="Generate" />
</form>
</template>

<script>
import { ref, reactive } from 'vue';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';
import { useEntityStore } from '@/stores/entity';
import { restRepo } from '@/repo/restRepo';

import { PeriodPicker } from '@nxt/components';
import { periodToIsoStrings } from '@nxt/libraries/period-formatters';
import { NxtModalSaveCancelFooter } from '@nxt/components';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();
    const timezone = useEntityStore().gridMeta.timezone;
    const { grid_id } = modal.data;

    const isGenerating = ref(false);
    const params = reactive({
      from: undefined,
      to: undefined,
    });

    const doGenerate = () => {
      const { from, to } = periodToIsoStrings(timezone)(params);

      isGenerating.value = true;
      restRepo
        .generatePayout({
          grid_id,
          date_from: from,
          date_to: to,
        })
        .then(() => {
          toast.success('Successfully generated a new payout');
          modal.done();
        })
        .catch(err => {
          const title = 'Error generating a new payout';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isGenerating.value = false;
        })
      ;
    };

    return {
      isGenerating,
      params,
      doGenerate,
    };
  },

  components: { PeriodPicker, NxtModalSaveCancelFooter },
};
</script>
