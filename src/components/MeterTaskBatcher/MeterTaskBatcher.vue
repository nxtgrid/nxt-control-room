<template>
<section class="card">
  <header class="card-header">
    <h2 class="h2">{{ title }}</h2>
  </header>
  <p v-if="loading">
    Loading...
  </p>
  <p v-else-if="!scheduledBatches.filter(({ is_deleted }) => !is_deleted).length">
    No scheduled {{ isFsControl ? 'rules' : 'scans' }}
  </p>
  <ul v-else class="table-list">
    <template v-for="(batch, index) in scheduledBatches" :key="index">
      <li v-if="!batch.is_deleted" class="table-list__row">
        <div class="table-list__flex-rule">
          <nxt-radio-buttons
            v-if="isFsControl"
            v-model="batch.fs_command"
            :options="batchCommandOptions"
            as-single-button
          />
          <nxt-radio-buttons
            v-else
            v-model="batch.task_type"
            :options="batchCommandOptions"
            as-single-button
          />
          <input
            style="width: auto;"
            class="nxt-input"
            type="time"
            v-model="batch.time"
          />
          <nxt-checkbox
            v-model="batch.is_repeating"
            label="Execute once"
            :true-value="false"
            :false-value="true"
          />
        </div>

        <div class="table-list__actions">
          <nxt-button
            title="Delete row"
            variant="empty"
            icon-name="mdiTrashCanOutline"
            icon-only
            @click="doDeleteBatch(batch, index)"
          />
        </div>
      </li>
    </template>
  </ul>
  <div
    v-if="batchesDiff.some(({ id }) => !id)"
    class="nxt-message nxt-message--warning mt-1"
  >
    <mdi-icon name="mdiAlertOutline" />
    <p class="p">
      If you schedule an action too close to current time, it may be executed only tomorrow
    </p>
  </div>
  <footer class="card-footer">
    <nxt-button
      size="small"
      @click="doAddBatch"
    >
      Add {{ isFsControl ? 'rule' : 'scan' }}
    </nxt-button>
    <nxt-button
      v-if="fsToggleStatusText"
      size="small"
      :disabled="!hpsIsOn"
      @click="doToggleFsNow"
    >
      Turn {{ fsToggleStatusText }} now
    </nxt-button>
    <nxt-button
      size="small"
      variant="primary"
      @click="doSave"
      :disabled="!batchesDiff.length"
    >
      Save
    </nxt-button>
  </footer>
</section>
</template>

<script>
import { equals } from 'ramda';
import { ref, computed } from 'vue';
import { useToast } from 'vue-toastification';
import { useEntityStore } from '@/stores/entity';
import { storeToRefs } from 'pinia';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { restRepo } from '@/repo/restRepo';
import { getCurrentTimeInTimezone, combineScheduledTaskTime, splitScheduledTaskTime } from '@/lib/time-helpers';

import { NxtCheckbox, NxtRadioButtons } from '@nxt/components/form';

export default {
  props: {
    isFsControl: {
      type: Boolean,
      default: false,
    },
  },

  setup(props) {
    const toast = useToast();
    const { gridMeta } = storeToRefs(useEntityStore());

    const loading = ref(true);
    const hpsIsOn = ref(true);
    const _fsIsOn = ref();

    const scheduledBatches = ref([]);
    let BATCHES_CACHED = [];

    const title = computed(() => {
      if(props.isFsControl) {
        const status = _fsIsOn.value === true ? 'on' :
          _fsIsOn.value === false ? 'off' :
            'unknown';
        return `Full Service Control Rules (FS currently ${ status })`;
      }
      return 'Scheduled scans';
    });

    const batchesDiff = computed(() => scheduledBatches.value
      .map(rule => {
        if(!rule.id) return rule;
        const cachedRule = BATCHES_CACHED.find(({ id }) => rule.id === id);
        if(equals(cachedRule, rule)) return null;
        return rule;
      })
      .filter(Boolean),
    );

    const fetchData = async () => {
      try {
        const { is_hps_on, is_fs_on } = await supabaseRepo.client
          .from('grids')
          .select('is_fs_on, is_hps_on')
          .eq('id', gridMeta.value.id)
          .single()
          .then(supabaseRepo.handleResponse)
        ;
        hpsIsOn.value = is_hps_on;
        _fsIsOn.value = is_fs_on;
        const batchQuery = supabaseRepo.client
          .from('directive_batches')
          .select('id, task_type, fs_command, hour, minute, is_repeating')
          .eq('grid_id', gridMeta.value.id)
          .is('is_deleted', false)
        ;

        if(props.isFsControl) batchQuery.not('fs_command', 'is', null);
        else batchQuery.is('fs_command', null);

        const _batches = await batchQuery.then(supabaseRepo.handleResponse);
        const newBatches = _batches.map(combineScheduledTaskTime(gridMeta.value.timezone));
        scheduledBatches.value = newBatches;
        BATCHES_CACHED = newBatches.map(batch => ({ ...batch }));
      }
      catch(err) {
        const title = 'Error fetching scheduled batch tasks';
        console.error(title, err);
        toast.error(`${ title }: ${ err.message }`);
      }
      finally {
        loading.value = false;
      }
    };
    fetchData();

    /**
     * CRUD
    **/

    const batchCommandOptions = props.isFsControl ?
      [
        { label: 'Off', value: 'OFF' },
        { label: 'On', value: 'ON' },
      ] :
      [
        { label: 'Voltage', value: 'READ_VOLTAGE' },
        { label: 'Power', value: 'READ_POWER' },
        { label: 'Current credit', value: 'READ_CURRENT_CREDIT' },
      ]
    ;

    const doAddBatch = () => {
      const newBatch = {
        [props.isFsControl ? 'fs_command' : 'task_type' ]: batchCommandOptions[props.isFsControl ? 1 : 0].value,
        time: getCurrentTimeInTimezone(gridMeta.value.timezone, { add: { value: 2, unit: 'm' } }),
        is_repeating: false,
      };
      scheduledBatches.value = [ ...scheduledBatches.value, newBatch ];
    };

    const doDeleteBatch = (batch, indexToRemove) => {
      if(batch.id) batch.is_deleted = true;
      else {
        scheduledBatches.value = scheduledBatches.value.filter((_, i) => i !== indexToRemove);
      }
    };

    const doSave = () => {
      const batchesToSave = batchesDiff.value
        .map(splitScheduledTaskTime(gridMeta.value.timezone))
        .map(batch => ({ ...batch, grid_id: gridMeta.value.id  }))
      ;
      restRepo
        .saveTaskBatches(batchesToSave)
        .then(() => {
          toast.success('Scheduled batch tasks saved');
          fetchData();
        })
        .catch(err => {
          const title = 'Error saving scheduled batch tasks';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
      ;
    };

    /**
     * FS Control specific
    **/

    const fsToggleStatusText = computed(() => {
      if(!props.isFsControl) return undefined;
      return _fsIsOn.value === true ? 'off' :
        _fsIsOn.value === false ? 'on' :
          undefined;
    });

    const doToggleFsNow = () => {
      const nowToggleRule = {
        fs_command: _fsIsOn.value ?  'OFF' : 'ON',
        time: getCurrentTimeInTimezone(gridMeta.value.timezone, { add: { value: 2, unit: 'm' } }),
        is_repeating: false,
      };
      scheduledBatches.value = [ ...scheduledBatches.value, nowToggleRule ];
      doSave();
    };

    return {
      loading,
      hpsIsOn,
      title,
      scheduledBatches,
      batchesDiff,

      batchCommandOptions,
      doAddBatch,
      doDeleteBatch,
      doSave,

      fsToggleStatusText,
      doToggleFsNow,
    };
  },

  components: { NxtCheckbox, NxtRadioButtons },
};
</script>

<style lang="scss">
.nxt-message {
  display: flex;
  align-items: center;
  column-gap: 8px;
  border: thin solid;
  border-radius: 4px;
  padding: 0.5rem 16px;
  color: $nxt-color-font-white;

  svg {
    flex-shrink: 0;
  }

  &--warning {
    border-color: $nxt-color-warn;
    background-color: rgba($nxt-color-warn, 0.85);
  }
}
</style>
