<template>
<form @submit.prevent="onSubmit">
  <p v-if="isCreatingFlow" class="p">
    Please be patient, the creation process may take some time to complete.
  </p>
  <p v-else class="p">
    No task collection has been assigned to this site. Please select the appropriate template.
  </p>
  <div class="nxt-form-column mt-1" style="max-width: 320px;">
    <label for="org-select">
      Template*
    </label>
    <nxt-select
      v-model="templateChoice"
      placeholder="Please select a template"
      :options="templateOptions"
      option-value="id"
      option-label="name"
      :disabled="isCreatingFlow"
    />
  </div>
  <footer class="card-footer">
    <nxt-button
      size="small"
      type="submit"
      :is-loading="isCreatingFlow"
      :disabled="!templateChoice || isCreatingFlow"
    >
      Submit
    </nxt-button>
  </footer>
</form>
</template>

<script>
import { ref } from 'vue';
import { useToast } from 'vue-toastification';
import { NxtSelect } from '@nxt/components/form';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { restRepo } from '@/repo/restRepo';

export default {
  props: {
    siteId: {
      type: String,
      required: true,
    },
  },

  emits: [ 'flow-created' ],

  setup(props, ctx) {
    const templateChoice = ref();
    const templateOptions = ref([]);
    supabaseRepo.client
      .from('pd_flow_templates')
      .select('id, name')
      .then(supabaseRepo.handleResponse)
      .then(options => templateOptions.value = options)
    ;

    const isCreatingFlow = ref(false);

    const onSubmit = () => {
      if(!templateChoice.value) return;
      isCreatingFlow.value = true;
      restRepo
        .createPdFlow({
          pd_flow_template_id: templateChoice.value,
          pd_site_id: parseInt(props.siteId),
          title: 'Poepjes',
        })
        .then(() => {
          ctx.emit('flow-created');
        })
        .catch(err => {
          console.error(err);
          useToast().warning('Something went wrong; please refresh the page');
        })
        .finally(() => {
          isCreatingFlow.value = false;
        })
      ;
    };

    return { templateChoice, templateOptions, isCreatingFlow, onSubmit };
  },

  components: { NxtSelect },
};
</script>
