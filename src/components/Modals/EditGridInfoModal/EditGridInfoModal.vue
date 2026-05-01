<template>
<form @submit.prevent="doSave">
  <p
    v-if="item.message"
    class="p mb-1 text-bold"
  >
    {{ item.message }}
  </p>
  <div
    v-if="item.editInputType === 'String'"
    class="nxt-form-column"
  >
    <label for="edit-item">
      {{ item.name }}
      <template v-if="item.unit">
        ({{ item.unit }})
      </template>
    </label>
    <input
      id="edit-item"
      type="text"
      class="nxt-input"
      v-model="params[item.key]"
    />
  </div>
  <div
    v-if="item.editInputType === 'Number'"
    class="nxt-form-column"
  >
    <label for="edit-item">
      {{ item.name }}
      <template v-if="item.unit">
        ({{ item.unit }})
      </template>
    </label>
    <input
      id="edit-item"
      type="number"
      class="nxt-input"
      v-model="params[item.key]"
      :step="item.numberStep ?? 1"
    />
  </div>
  <nxt-checkbox
    v-if="item.editInputType === 'Boolean'"
    :label="item.name"
    class="mt-0-half"
    v-model="params[item.key]"
  />
  <nxt-modal-save-cancel-footer :is-disabled="isSaving" />
</form>
</template>

<script>
import { ref, reactive } from 'vue';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { NxtCheckbox } from '@nxt/components/form';
import { NxtModalSaveCancelFooter } from '@nxt/components';
import { produceAudit } from '@/lib/produce-audit';

const GRID_PROPERTY_MAP = {
  kwp: 'kWp',
  kwh: 'kWh',
};

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const { item, itemValue, gridId, jsonB } = modal.data;

    const cachedOldValue = itemValue;

    const isSaving = ref(false);
    const params = reactive({
      [item.key]: cachedOldValue,
    });

    const doSave = () => {
      isSaving.value = true;
      let updateObj;

      // Set to null if empty
      if(params[item.key] === '') params[item.key] = null;

      // If we have JSONB data, update entire object
      if(jsonB) {
        // This only works with data nested ONE level deep!
        const [ column, property ] = item.key.split('.');
        updateObj = {
          [column]: { ...jsonB, [property]: params[item.key] },
        };
      }
      else {
        updateObj = { ...params };
      }

      supabaseRepo.client
        .from('grids')
        .update(updateObj)
        .eq('id', gridId)
        .then(supabaseRepo.handleResponse)
        .then(() => {
          toast.success('Successfully updated grid parameter');
          produceAudit(auditMeta => ({
            message: `${ auditMeta.author_name } updated ${ GRID_PROPERTY_MAP[item.key] ?? item.key } in ${ auditMeta.grid_name } from ${ cachedOldValue } to ${ params[item.key] }`,
          }));
          modal.done();
        })
        .catch(err => {
          const title = 'Error updating grid parameter';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isSaving.value = false;
        })
      ;
    };

    return {
      item,
      params,
      doSave,
      isSaving,
    };
  },

  components: { NxtCheckbox, NxtModalSaveCancelFooter },
};
</script>
