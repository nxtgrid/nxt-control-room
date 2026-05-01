<template>
<form @submit.prevent="updateMeterType">
  <div class="nxt-form-column">
    <label for="type-select">Meter type</label>
    <nxt-select
      id="type-select"
      v-model="meterType"
      :options="meterTypes"
      placeholder="Meter type"
    />
  </div>

  <nxt-modal-save-cancel-footer :is-disabled="isSaving" />
</form>
</template>

<script>
import { ref } from 'vue';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { NxtSelect } from '@nxt/components/form';
import { NxtModalSaveCancelFooter } from '@nxt/components';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const { options, meter_id } = modal.data;
    const isSaving = ref(false);
    const meterType = ref(options.meter_type);
    const meterTypes = ref([ 'HPS', 'FS' ]);

    const updateMeterType = () => {
      isSaving.value = true;

      supabaseRepo.client
        .from('meters')
        .update({ meter_type: meterType.value })
        .eq('id', meter_id)
        .then(() => {
          toast.success('Meter type successfully updated');
          modal.done();
        })
        .catch(err => {
          const title = 'Error updating meter type';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isSaving.value = false;
        })
      ;
    };

    return {
      updateMeterType,
      isSaving,
      meterType,
      meterTypes,
    };
  },

  components: { NxtSelect, NxtModalSaveCancelFooter  },
};
</script>
