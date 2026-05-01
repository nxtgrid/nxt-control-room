<template>
<form @submit.prevent="setPowerLimit">
  <p class="p">
    You can set the meter's power limit here for when the grid is in HPS mode.
    <template v-if="gridIsInFsMode">
      Since the grid is <strong>currently in FS mode</strong>, the power limit will only be applied when it switches to HPS mode.
    </template>
    <template v-else>
      Since the grid is currently in HPS mode, it will be applied immediately.
    </template>
  </p>
  <div class="nxt-form-column mt-1">
    <label for="hps-power-limit">HPS mode power limit</label>
    <div class="nxt-input-with-prefix">
      <span class="nxt-input-prefix text-bold">W</span>
      <input
        id="hps-power-limit"
        type="number"
        class="nxt-input"
        v-model="powerLimitHpsMode"
        min="0"
        required
      />
    </div>
  </div>

  <nxt-modal-save-cancel-footer :is-disabled="isSaving" />
</form>
</template>

<script>
import { ref } from 'vue';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';
import { restRepo } from '@/repo/restRepo';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { produceAudit } from '@/lib/produce-audit';

import { NxtModalSaveCancelFooter } from '@nxt/components';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const { meter_id, meter_external_reference, options } = modal.data;
    const isSaving = ref(false);
    const powerLimitHpsMode = ref(options.power_limit_hps_mode);
    const gridIsInFsMode = options.should_fs_be_on;

    const setPowerLimit = async () => {
      isSaving.value = true;
      const newPowerLimit = powerLimitHpsMode.value;

      try {
        // Update meter
        await supabaseRepo.client
          .from('meters')
          .update({
            power_limit_hps_mode: newPowerLimit,
            // We also immediately set the intended power limit based on what mode the grid is in currently
            power_limit_should_be: gridIsInFsMode ? 0 : newPowerLimit,
            power_limit_should_be_updated_at: new Date().toISOString(),
          })
          .eq('id', meter_id)
          .then(supabaseRepo.handleResponse)
        ;

        // If the grid is in HPS mode, we can immediately set the power limit to the new value
        if(!gridIsInFsMode) {
          await restRepo.createMeterInteraction({
            meter_id,
            meter_interaction_type: 'SET_POWER_LIMIT',
            target_power_limit: newPowerLimit,
          });
        }

        toast.success('Successfully set power limit for HPS mode');
        modal.done();

        produceAudit(auditMeta => ({
          message: `${ auditMeta.author_name } set HPS mode power limit for meter ${ meter_external_reference } in ${ auditMeta.grid_name } to ${ newPowerLimit }W`,
          meter_id,
        }));
      }
      catch(err) {
        const title = 'Error setting power limit for HPS mode';
        console.error(title, err);
        toast.error(`${ title }: ${ err.message }`);
      }
      finally {
        isSaving.value = false;
      }
    };

    return {
      setPowerLimit,
      isSaving,
      powerLimitHpsMode,
      gridIsInFsMode,
    };
  },

  components: { NxtModalSaveCancelFooter },
};
</script>
