<template>
<form @submit.prevent="saveMeter">
  <div class="nxt-form-column">
    <label for="nickname">Nickname</label>
    <input
      id="nickname"
      type="text"
      class="nxt-input"
      v-model="params.nickname"
    />
  </div>
  <div class="nxt-form-column mt-1">
    <nxt-checkbox
      label="Is cabin meter"
      v-model="params.is_cabin_meter"
    />
  </div>
  <div class="nxt-form-column mt-1">
    <label for="pole-select">
      Pole
    </label>
    <nxt-select
      id="pole-select"
      v-model="params.pole_id"
      :options="poles"
      option-label="external_reference"
      option-value="id"
      placeholder="Select pole"
    />
  </div>

  <div class="nxt-form-row mt-1">
    <div class="nxt-form-column nxt-form-column--50">
      <label for="latitude">
        Latitude
      </label>
      <input
        id="latitude"
        type="number"
        class="nxt-input nxt-input--hide-spinner"
        v-model="params.latitude"
        inputmode="decimal"
        :disabled="!!params.pole_id"
        min="-90"
        max="90"
        step="any"
      />
    </div>
    <div class="nxt-form-column nxt-form-column--50">
      <label for="longitude">
        Longitude
      </label>
      <input
        id="longitude"
        type="number"
        class="nxt-input nxt-input--hide-spinner"
        v-model="params.longitude"
        inputmode="decimal"
        :disabled="!!params.pole_id"
        min="-180"
        max="180"
        step="any"
      />
    </div>
    <div class="meter-edit-modal__copy-coords">
      <click-to-copy :source="`${ params.latitude }, ${ params.longitude }`" />
    </div>
  </div>

  <nxt-modal-save-cancel-footer :is-disabled="isSaving" />
</form>
</template>

<script>
import { pick } from 'ramda';
import { ref, reactive, watch } from 'vue';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { NxtCheckbox } from '@nxt/components/form';
import { NxtSelect } from '@nxt/components/form';
import { NxtModalSaveCancelFooter, ClickToCopy } from '@nxt/components';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const { meter, grid_id } = modal.data;

    // Copy params into local reactive object
    const params = reactive(pick([
      'nickname', 'longitude', 'latitude', 'is_cabin_meter',
    ], meter));

    // Set longitude and latitude based on pole location
    params.pole_id = meter.pole?.id ?? null;
    if(params.pole_id) {
      const [ longitude, latitude ] = meter.pole.location_geom.coordinates;
      params.longitude = longitude;
      params.latitude = latitude;
    }

    const poles = ref([]);
    supabaseRepo.client
      .from('poles')
      .select('id, external_reference, location_geom')
      .match({ grid_id })
      .order('external_reference')
      .then(supabaseRepo.handleResponse)
      .then(_poles => { poles.value = _poles; })
    ;

    watch(() => params.pole_id, id => {
      const pole = poles.value.find(pole => pole.id === id);
      if(pole) {
        const [ longitude, latitude ] = pole.location_geom.coordinates;
        params.longitude = longitude;
        params.latitude = latitude;
      }
    });

    const isSaving = ref(false);

    const saveMeter = () => {
      isSaving.value = true;

      supabaseRepo.client
        .from('meters')
        .update(params)
        .eq('id', meter.id)
        .then(supabaseRepo.handleResponse)
        .then(() => {
          toast.success(`Successfully updated meter ${ meter.external_reference }`);
          modal.done();
        })
        .catch(err => {
          const title = 'Error updating meter';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isSaving.value = false;
        })
      ;
    };

    return { params, poles, isSaving, saveMeter };
  },

  components: { NxtSelect, NxtModalSaveCancelFooter, NxtCheckbox, ClickToCopy },
};
</script>

<style lang="scss">
.meter-edit-modal__copy-coords {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding-top: 1.25rem;
  margin-left: -8px;
}
</style>
