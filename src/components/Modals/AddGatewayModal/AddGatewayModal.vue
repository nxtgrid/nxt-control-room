<template>
<form @submit.prevent="doSave">
  <div class="nxt-form-column">
    <label for="external_reference">
      External reference
    </label>
    <input
      id="external_reference"
      type="text"
      class="nxt-input"
      v-model="params.external_reference"
      required
    />
  </div>
  <nxt-modal-save-cancel-footer :is-disabled="isSaving" />
</form>
</template>

<script>
import { ref, reactive } from 'vue';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';

import { NxtModalSaveCancelFooter } from '@nxt/components';
import { restRepo } from '@/repo/restRepo';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const { grid_id } = modal.data;
    const isSaving = ref(false);

    const params = reactive({
      grid_id,
      external_reference: '',
      external_system: 'CALIN',
    });

    const doSave = () => {
      isSaving.value = true;

      restRepo.fetcher
        .post('dcus/assign', {
          json: params,
        })
        .catch(restRepo.unwrapError)
        .then(({ assignDcu }) => {
          toast.success('Gateway successfully assigned to grid');
          modal.done(assignDcu);
        })
        .catch(err => {
          const title = 'Error assigning Gateway';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isSaving.value = false;
        })
      ;
    };

    return {
      params,
      doSave,
      isSaving,
    };
  },

  components: { NxtModalSaveCancelFooter },
};
</script>
