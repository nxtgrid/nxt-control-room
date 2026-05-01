<template>
<div style="max-width: 520px;">
  <section class="card card--warn flex-horizontal" >
    <mdi-icon name="mdiAlertOutline" class="no-shrink" />
    <p class="text-bold">Epicollect rate limits may prevent syncing surveys from multiple organizations. If this happens, wait an hour before retrying.</p>
  </section>
  <section class="card mt-1">
    <form @submit.prevent="syncOneOrganization">
      <header class="card-header">
        <h1 class="h2">
          Sync one organization
        </h1>
        <p>This will import the latest surveys for the selected organization (Note that only organizations with valid Epicollect credentials will show here)</p>
      </header>

      <nxt-select
        v-model="oneOrganizationParams.id"
        :options="organizations"
        option-label="name"
        option-value="id"
        placeholder="Please select an organization"
        required
      />

      <footer class="card-footer">
        <nxt-button
          size="small"
          type="submit"
        >
          Import organization surveys
        </nxt-button>
      </footer>
    </form>
  </section>

  <section class="card mt-1">
    <form @submit.prevent="syncOneSurvey">
      <header class="card-header">
        <h1 class="h2">
          Import one specific survey
        </h1>
        <p>You need to provide the organization and the survey uuid</p>
      </header>

      <div class="mt-1">
        <nxt-select
          v-model="oneSurveyParams.organization_id"
          :options="organizations"
          option-label="name"
          option-value="id"
          placeholder="Please select an organization"
          required
        />
      </div>
      <div class="mt-1">
        <input
          id="uuid"
          type="text"
          class="nxt-input"
          placeholder="Survey uuid"
          required
          v-model="oneSurveyParams.uuid"
        />
      </div>

      <footer class="card-footer">
        <nxt-button
          size="small"
          type="submit"
        >
          Import a single survey
        </nxt-button>
      </footer>
    </form>
  </section>
</div>
</template>

<script>
import { ref, reactive } from 'vue';
import { useToast } from 'vue-toastification';
import { restRepo } from '@/repo/restRepo';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { NxtSelect } from '@nxt/components/form';

export default {
  setup() {
    const toast = useToast();

    const organizations = ref([]);

    supabaseRepo.client
      .from('organizations')
      .select('id, name')
      .not('epicollect_contract_survey_client_id', 'is', null)
      .not('epicollect_contract_survey_secret', 'is', null)
      .not('epicollect_contract_survey_slug', 'is', null)
      .order('name')
      .then(supabaseRepo.handleResponse)
      .then(_orgs => organizations.value = _orgs)
    ;

    const oneOrganizationParams = reactive({
      id: undefined,
    });

    const oneSurveyParams = reactive({
      organization_id: undefined,
      uuid: '',
    });

    const syncOneOrganization = () => restRepo
      .syncEpicollectOneOrganization(oneOrganizationParams)
      .then(() => {
        toast.success('Successfully imported the Epicollect survey');
      })
      .catch(err => {
        toast.error(err.message);
      })
    ;

    const syncOneSurvey = () => restRepo
      .syncEpicollectOneSurvey(oneSurveyParams)
      .then(() => {
        toast.success('Successfully imported the Epicollect survey');
      })
      .catch(err => {
        toast.error(err.message);
      })
    ;

    return { organizations, oneOrganizationParams, oneSurveyParams, syncOneOrganization, syncOneSurvey };
  },

  components: { NxtSelect },
};
</script>
