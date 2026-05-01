<template>
<form @submit.prevent="doSave">
  <div class="nxt-form-column">
    <label for="grid-name">
      Name*
    </label>
    <input
      id="grid-name"
      type="text"
      class="nxt-input"
      v-model="params.name"
      required
    />
  </div>

  <div class="nxt-form-column mt-1">
    <label for="org-select">
      Organization*
    </label>
    <nxt-select
      id="org-select"
      v-model="params.organization_id"
      :options="organizations"
      option-label="name"
      option-value="id"
      placeholder="Please select an organization"
      required
    />
  </div>

  <div class="nxt-form-row mt-1">
    <div class="nxt-form-column nxt-form-column--50">
      <label for="latitude">
        Latitude*
      </label>
      <input
        id="latitude"
        type="number"
        class="nxt-input nxt-input--hide-spinner"
        v-model="params.latitude"
        inputmode="decimal"
        required
        min="-90"
        max="90"
        step="any"
      />
    </div>
    <div class="nxt-form-column nxt-form-column--50">
      <label for="longitude">
        Longitude*
      </label>
      <input
        id="longitude"
        type="number"
        class="nxt-input nxt-input--hide-spinner"
        v-model="params.longitude"
        inputmode="decimal"
        required
        min="-180"
        max="180"
        step="any"
      />
    </div>
  </div>

  <nxt-modal-save-cancel-footer :is-disabled="isSaving" />
</form>
</template>

<script>
import { ref, reactive } from 'vue';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { NxtSelect } from '@nxt/components/form';
import { NxtModalSaveCancelFooter } from '@nxt/components';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const isSaving = ref(false);
    const params = reactive({
      name: null,
      organization_id: null,
      latitude: null,
      longitude: null,
    });

    const organizations = ref([]);
    supabaseRepo.client
      .from('organizations')
      .select('id, name')
      .order('name')
      .then(supabaseRepo.handleResponse)
      .then(_organizations => organizations.value = _organizations)
    ;

    const doSave = () => {
      isSaving.value = true;
      supabaseRepo.client
        .from('grids')
        .insert({
          name: params.name,
          organization_id: params.organization_id,
          location_geom: {
            type: 'Point',
            coordinates: [ params.longitude, params.latitude ],
          },
        })
        .then(supabaseRepo.handleResponse)
        .then(() => {
          toast.success('Successfully created new grid');
          modal.done();
        })
        .catch(err => {
          const title = 'Error saving grid';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isSaving.value = false;
        })
      ;
    };

    return {
      isSaving,
      params,
      organizations,
      doSave,
    };
  },

  components: { NxtSelect, NxtModalSaveCancelFooter },
};
</script>
