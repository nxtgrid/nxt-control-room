<template>
<form @submit.prevent="doSave">
  <div class="nxt-form-column">
    <label for="deployed-at">Deployed at</label>
    <input
      id="deployed-at"
      type="date"
      class="nxt-input"
      v-model="params.deployed_at"
    />
  </div>
  <div class="nxt-form-column mt-1">
    <label for="commissioned-at">Commissioned at</label>
    <input
      id="commissioned-at"
      type="date"
      class="nxt-input"
      v-model="params.commissioned_at"
    />
  </div>
  <nxt-modal-save-cancel-footer :is-disabled="isSaving" />
</form>
</template>

<script>
import { ref, reactive } from 'vue';
import dayjs from 'dayjs';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { NxtModalSaveCancelFooter } from '@nxt/components';

// We convert a UTC timestamp to timezoned date so we have the date in grid
// time, being on the wrong day due to time difference
const utcTimestampToTimezonedDateInput = (timezone, utcTimestamp) =>
  utcTimestamp ? dayjs.utc(utcTimestamp).tz(timezone).format('YYYY-MM-DD') : null;

// We store the date in the grid timezone, converted to UTC,
// and put it at 12:00 grid time
const dateInputInTimezoneToUtcTimestamp = (timezone, dateInput) =>
  dateInput?.length ? dayjs.tz(dateInput + '12:00', timezone).toISOString() : null
;

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const { gridId, timezone, deployed_at, commissioned_at } = modal.data;

    const isSaving = ref(false);
    const params = reactive({
      deployed_at: utcTimestampToTimezonedDateInput(timezone, deployed_at),
      commissioned_at: utcTimestampToTimezonedDateInput(timezone, commissioned_at),
    });

    const doSave = () => {
      isSaving.value = true;

      const deployed_at = dateInputInTimezoneToUtcTimestamp(timezone, params.deployed_at);
      const commissioned_at = dateInputInTimezoneToUtcTimestamp(timezone, params.commissioned_at);

      supabaseRepo.client
        .from('grids')
        .update({ deployed_at, commissioned_at })
        .eq('id', gridId)
        .then(() => {
          toast.success('Successfully updated grid');
          modal.done();
        })
        .catch(err => {
          const title = 'Error updating grid';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isSaving.value = false;
        })
      ;
    };

    return { params, doSave, isSaving };
  },

  components: { NxtModalSaveCancelFooter },
};
</script>
