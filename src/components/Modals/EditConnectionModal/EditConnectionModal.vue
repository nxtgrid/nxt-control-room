<template>
<form @submit.prevent="doSave">
  <div class="nxt-form-column">
    <label for="women">
      Number of women and girls provided to
    </label>
    <input
      id="women"
      type="number"
      class="nxt-input"
      v-model="params.women_impacted"
      step="1"
      min="0"
      style="max-width: 120px;"
    />
  </div>

  <nxt-checkbox
    class="mt-1"
    label="Public"
    v-model="params.is_public"
  />
  <nxt-checkbox
    class="mt-1"
    label="Residential"
    v-model="params.is_residential"
  />
  <nxt-checkbox
    class="mt-1"
    label="Commercial"
    v-model="params.is_commercial"
  />
  <nxt-button
    type="button"
    size="small"
    variant="danger"
    icon-name="mdiTrashCanOutline"
    class="mt-2"
    @click="deleteConnection"
    :disabled="hasMeters"
  >
    Delete connection
  </nxt-button>

  <nxt-modal-save-cancel-footer :is-disabled="isSaving" />
</form>
</template>

<script>
import { pick } from 'ramda';
import { ref, reactive } from 'vue';
import { useToast } from 'vue-toastification';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useNxtModal } from '@nxt/components/NxtModal';

import { NxtCheckbox } from '@nxt/components/form';
import { NxtModalSaveCancelFooter } from '@nxt/components';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();
    const isSaving = ref(false);

    const { connection } = modal.data;
    const hasMeters = !!connection.meters.length;

    // Copy params into local reactive object
    const params = reactive(pick([
      'women_impacted',
      'is_public',
      'is_residential',
      'is_commercial',
    ], connection));

    const doSave = () => {
      isSaving.value = true;

      supabaseRepo.client
        .from('connections')
        .update(params)
        .eq('id', connection.id)
        .then(supabaseRepo.handleResponse)
        .then(() => {
          toast.success('Successfully updated connection');
          modal.done();
        })
        .catch(err => {
          const title = 'Error saving changes';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isSaving.value = false;
        })
      ;

    };

    const deleteConnection = () => {
      if(hasMeters) return;
      isSaving.value = true;
      supabaseRepo.client
        .from('connections')
        .update({ deleted_at: new Date() })
        .eq('id', connection.id)
        .then(supabaseRepo.handleResponse)
        .then(() => {
          toast.success(`Removed connection ${ connection.id }.`);
          modal.done({ redirect: true });
        })
        .catch(err => {
          const title = 'Error deleting connection';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isSaving.value = false;
        })
      ;
    };

    return {
      doSave,
      deleteConnection,
      isSaving,
      params,
      hasMeters,
    };
  },

  components: { NxtCheckbox, NxtModalSaveCancelFooter },
};
</script>
