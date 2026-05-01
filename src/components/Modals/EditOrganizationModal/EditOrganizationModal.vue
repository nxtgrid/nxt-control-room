<template>
<form @submit.prevent="save">
  <fieldset class="nxt-form-fieldset">
    <legend>Epicollect</legend>
    <div class="nxt-form-column">
      <label for="epicollect_contract_survey_client_id">Client ID</label>
      <input
        id="epicollect_contract_survey_client_id"
        class="nxt-input"
        v-model="params.epicollect_contract_survey_client_id"
      />
    </div>
    <div class="nxt-form-column mt-1">
      <label for="epicollect_contract_survey_secret">Secret</label>
      <input
        id="epicollect_contract_survey_secret"
        class="nxt-input"
        v-model="params.epicollect_contract_survey_secret"
      />
    </div>
    <div class="nxt-form-column mt-1">
      <label for="epicollect_contract_survey_slug">Slug</label>
      <input
        id="epicollect_contract_survey_slug"
        class="nxt-input"
        v-model="params.epicollect_contract_survey_slug"
      />
    </div>
  </fieldset>
  <fieldset class="nxt-form-fieldset mt-1">
    <legend>Telegram</legend>
    <div class="nxt-form-column">
      <label for="developer_group_telegram_chat_id">Chat ID</label>
      <input
        id="developer_group_telegram_chat_id"
        class="nxt-input"
        v-model="params.developer_group_telegram_chat_id"
      />
    </div>
  </fieldset>

  <nxt-modal-save-cancel-footer :is-disabled="isSaving" />
</form>
</template>

<script>
import { pick } from 'ramda';
import { ref, reactive } from 'vue';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { NxtModalSaveCancelFooter } from '@nxt/components';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();
    const isSaving = ref(false);

    const params = reactive(pick([
      'epicollect_contract_survey_client_id',
      'epicollect_contract_survey_secret',
      'epicollect_contract_survey_slug',
      'developer_group_telegram_chat_id',
    ], modal.data.organization));

    const save = () => {
      isSaving.value = true;
      supabaseRepo.client
        .from('organizations')
        .update(params)
        .eq('id', modal.data.organization.id)
        .then(supabaseRepo.handleResponse)
        .then(() => {
          toast.success('Successfully updated organization parameters');
          modal.done();
        })
        .catch(err => {
          const title = 'Error updating organization parameters';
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
      save,
      isSaving,
    };
  },

  components: { NxtModalSaveCancelFooter },
};
</script>
