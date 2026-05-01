<template>
<form @submit.prevent="setPowerLimit">
  <p class="p">
    This will create a command to set the power limit.
  </p>
  <div class="nxt-form-column mt-1">
    <label for="power-limit">Power limit</label>
    <div class="nxt-input-with-prefix">
      <span class="nxt-input-prefix text-bold">W</span>
      <input
        id="power-limit"
        type="number"
        class="nxt-input"
        v-model="powerLimitShouldBe"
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
import { supabaseRepo } from '@/repo/supabaseRepo';
import { restRepo } from '@/repo/restRepo';

import { NxtModalSaveCancelFooter } from '@nxt/components';
import { produceAudit } from '@/lib/produce-audit';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const { meter_id, meter_external_reference, options } = modal.data;
    const isSaving = ref(false);
    const powerLimitShouldBe = ref(options.power_limit_should_be);

    const setPowerLimit = async () => {
      isSaving.value = true;
      const newPowerLimit = powerLimitShouldBe.value;

      try {
        // Update meter
        await supabaseRepo.client
          .from('meters')
          .update({
            power_limit_should_be: newPowerLimit,
            power_limit_should_be_updated_at: new Date().toISOString(),
          })
          .eq('id', meter_id)
          .then(supabaseRepo.handleResponse)
        ;

        await restRepo.createMeterInteraction({
          meter_id,
          meter_interaction_type: 'SET_POWER_LIMIT',
          target_power_limit: newPowerLimit,
        });

        toast.success('Successfully set meter power limit');
        modal.done();

        produceAudit(auditMeta => ({
          message: `${ auditMeta.author_name } set the power limit for meter ${ meter_external_reference } in ${ auditMeta.grid_name } to ${ newPowerLimit }W`,
          meter_id,
        }));
      }
      catch(err) {
        const title = 'Error setting meter power limit';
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
      powerLimitShouldBe,
    };
  },

  components: { NxtModalSaveCancelFooter },
};
</script>
