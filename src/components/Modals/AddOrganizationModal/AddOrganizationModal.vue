<template>
<form @submit.prevent="doSave">
  <div class="nxt-form-column">
    <label for="name">Name*</label>
    <input
      id="name"
      type="text"
      class="nxt-input"
      v-model="info.name"
      required
    />
  </div>

  <div class="nxt-form-column mt-1">
    <label for="name">Formal name*</label>
    <input
      id="formal_name"
      type="text"
      class="nxt-input"
      v-model="info.formal_name"
      required
    />
  </div>

  <div class="nxt-form-column mt-1">
    <label for="email">Email*</label>
    <input
      id="email"
      type="email"
      class="nxt-input"
      v-model="info.email"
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
import { supabaseRepo } from '@/repo/supabaseRepo';

import { NxtModalSaveCancelFooter } from '@nxt/components';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const info = reactive({
      name: '',
      formal_name: '',
      email: '',
    });

    const isSaving = ref(false);

    const doSave = () => {
      isSaving.value = true;
      supabaseRepo
        .createOrganization(info)
        .then(() => {
          toast.success(`Created ${ info.name } organization`);
          modal.done();
        })
        .catch(err => {
          const title = 'Error creating organization';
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
      isSaving,
      info,
    };
  },

  components: { NxtModalSaveCancelFooter },
};
</script>
