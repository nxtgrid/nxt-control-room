<template>
<p v-if="canRemove" class="p">
  Do you want to remove gateway {{ external_reference }}?
</p>
<p v-else class="p">
  Can't remove gateway because it still has meters installed
</p>

<div class="nxt-modal-footer">
  <nxt-button
    size="small"
    @click="doClose"
    :disabled="isSaving"
  >
    Cancel
  </nxt-button>
  <nxt-button
    v-if="canRemove"
    variant="primary"
    size="small"
    :disabled="isSaving"
    @click="doRemove"
  >
    Remove
  </nxt-button>
</div>
</template>

<script>
import { ref } from 'vue';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';
import { restRepo } from '@/repo/restRepo';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const { id, external_reference, num_meters } = modal.data;
    const canRemove = !num_meters;
    const isSaving = ref(false);

    const doRemove = () => {
      if(!canRemove) return;
      isSaving.value = true;

      restRepo.fetcher
        .put(`dcus/unassign/${ id }`)
        .json()
        .catch(restRepo.unwrapError)
        .then(() => {
          toast.success('Removing gateway from CALIN..');
          modal.done({ redirect: true });
        })
        .catch(err => {
          const title = 'Error removing gateway';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isSaving.value = false;
        })
      ;
    };

    return {
      external_reference,
      canRemove,
      doClose: modal.close,
      doRemove,
      isSaving,
    };
  },
};
</script>
