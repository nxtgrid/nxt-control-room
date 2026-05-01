<template>
<div class="requested-meters">
  <p class="h5">Requested meter{{ isDualMeterGrid ? 's' : '' }}</p>
  <ul class="table-list mb-1">
    <template v-for="(meter, index) in internalMeters" :key="meter.id">
      <li v-if="!meter.is_deleted" class="table-list__row">
        <div class="table-list__flex-rule">
          <nxt-select
            v-if="isDualMeterGrid"
            v-model="meter.meter_type"
            :options="[ 'HPS', 'FS' ]"
            :disabled="filterOutDeleted(internalMeters).length > 1"
            @change="updatePhaseAndFeeOnTypeChange(meter, $event)"
          />
          <nxt-select
            v-model="meter.meter_phase"
            :options="[ { label: 'Single-phase', value: 'SINGLE_PHASE' }, { label: 'Three-phase', value: 'THREE_PHASE'} ]"
            :disabled="defaultFees.is_three_phase_supported === false || (isDualMeterGrid && meter.meter_type === 'HPS')"
            @change="updateFeeOnPhaseChange(meter, $event)"
          />
          <div class="nxt-input-with-prefix">
            <span class="nxt-input-prefix">₦</span>
            <input
              type="number"
              required
              class="nxt-input nxt-input--number"
              step="100"
              v-model="meter.fee"
            />
          </div>
        </div>
        <div class="table-list__actions">
          <nxt-button
            title="Delete meter"
            variant="empty"
            icon-name="mdiTrashCanOutline"
            icon-only
            @click="doDeleteMeter(meter, index)"
          />
        </div>
      </li>
    </template>
  </ul>

  <div class="requested-meters__actions">
    <nxt-button
      v-if="hasChanges"
      size="small"
      @click="reset(meters)"
    >
      Cancel
    </nxt-button>
    <nxt-button
      size="small"
      @click="doAddMeter"
      :disabled="filterOutDeleted(internalMeters).length > (isDualMeterGrid ? 1 : 0)"
    >
      Add requested meter
    </nxt-button>
    <nxt-button
      size="small"
      variant="primary"
      :disabled="!hasChanges"
      @click="doSave"
    >
      Save
    </nxt-button>
  </div>
</div>
</template>

<script>
import { equals } from 'ramda';
import { ref, computed, watch } from 'vue';
import { useToast } from 'vue-toastification';
import { useEntityStore } from '@/stores/entity';
import { restRepo } from '@/repo/restRepo';

import { NxtSelect } from '@nxt/components/form';

export default {
  props: {
    connectionId: {
      type: Number,
      required: true,
    },
    meters: {
      type: Array,
      default: () => [],
    },
    defaultFees: {
      type: Object,
      required: true,
    },
  },

  emits: [ 'refresh' ],

  setup(props, ctx) {
    const toast = useToast();
    const internalMeters = ref([]);
    const isDualMeterGrid = useEntityStore().gridMeta.uses_dual_meter_setup;

    const filterOutDeleted = meters => meters.filter(({ is_deleted }) => !is_deleted);

    const reset = meters =>
      internalMeters.value = [ ...meters.map(meter => ({ ...meter })) ];

    const hasChanges = computed(() => {
      if(internalMeters.value.length !== props.meters.length) return true;
      if(internalMeters.value.some(({ id }) => !id)) return true;
      return internalMeters.value.some(meter => {
        const original = props.meters.find(({ id }) => id === meter.id);
        return !equals(meter, original);
      });
    });

    // Make a copy for internal use so we don't mutate original data directly
    watch(() => props.meters, reset, { immediate: true });

    const doAddMeter = () => {
      const meter_type = filterOutDeleted(internalMeters.value)[0]?.meter_type === 'HPS' ? 'FS' : 'HPS';
      internalMeters.value = [ ...internalMeters.value, {
        meter_type,
        meter_phase: 'SINGLE_PHASE',
        fee: meter_type === 'HPS'
          ? props.defaultFees.default_hps_connection_fee
          : props.defaultFees.default_fs_1_phase_connection_fee,
      } ];
    };

    const doDeleteMeter = (meter, indexToRemove) => {
      if(meter.id) meter.is_deleted = true;
      else {
        internalMeters.value = internalMeters.value.filter((_, i) => i !== indexToRemove);
      }
    };

    const updatePhaseAndFeeOnTypeChange = (meter, evt) => {
      const { value } = evt.target;
      meter.meter_phase = 'SINGLE_PHASE';
      if(value === 'HPS') meter.fee = props.defaultFees.default_hps_connection_fee;
      if(value === 'FS') meter.fee = props.defaultFees.default_fs_1_phase_connection_fee;
    };

    const updateFeeOnPhaseChange = (meter, evt) => {
      const { value } = evt.target;
      // In single meter grids the default, single phase fee is the single phase fee to set to.
      // In dual meter grids, the phase can only be changed for FS meters, so those fees are used.
      if(value === 'SINGLE_PHASE') meter.fee = isDualMeterGrid.value ?
        props.defaultFees.default_fs_1_phase_connection_fee :
        props.defaultFees.default_hps_connection_fee
      ;
      if(value === 'THREE_PHASE') meter.fee = props.defaultFees.default_fs_3_phase_connection_fee;
    };

    const doSave = () => {
      restRepo.fetcher
        .post('connections/upsert-requested-meters', { json: {
          connection_id: props.connectionId,
          requested_meters: internalMeters.value,
        } })
        .catch(restRepo.unwrapError)
        .then(() => {
          toast.success('Changes to requested meters saved');
          ctx.emit('refresh');
        })
      ;
    };

    return {
      isDualMeterGrid,
      internalMeters,
      filterOutDeleted,
      reset,
      hasChanges,
      doAddMeter,
      doDeleteMeter,
      updatePhaseAndFeeOnTypeChange,
      updateFeeOnPhaseChange,
      doSave,
    };
  },

  components: { NxtSelect },
};
</script>

<style lang="scss">
.requested-meters {
  display: flex;
  flex-direction: column;
  border: thin solid $nxt-color-background-light;
  border-radius: 8px;
  padding: 1rem 16px;
  margin-top: 1rem;
  overflow: hidden;

  @media(min-width: $macbook-air) {
    margin-top: 0;
  }

  .nxt-input--number {
    max-width: 120px;
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    column-gap: 8px;
    margin-top: auto;
  }
}
</style>
