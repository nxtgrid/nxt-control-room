<template>
<footer class="card-footer">
  <template v-if="!minimalUi">
    <nxt-button
      size="small"
      icon-name="mdiCurrencyUsd"
      @click="openTopUpModal"
    >
      Top-up
    </nxt-button>

    <nxt-popover placement="bottom-start" padding="0">
      <template #trigger="{ uid, isVisible, togglePopover }">
        <nxt-button
          :id="uid"
          size="small"
          icon-name="mdiCogOutline"
          icon-right-name="mdiChevronDown"
          :is-active="isVisible"
          @click="togglePopover"
        >
          Advanced
        </nxt-button>
      </template>
      <template #default="{ closePopover }">
        <ul class="nxt-tiered-menu">
          <li
            v-for="{ label, icon, command, disabled } in advancedOptions"
            :key="label"
          >
            <button
              v-if="command && !disabled"
              class="nxt-tiered-menu__item nxt-tiered-menu__item--button with-any-focus-padded"
              @click="command(); closePopover();"
            >
              <mdi-icon :name="icon" />
              {{ label }}
            </button>
            <p
              v-else
              class="nxt-tiered-menu__item"
            >
              <mdi-icon :name="icon" />
              {{ label }}
            </p>
          </li>
        </ul>
      </template>
    </nxt-popover>
  </template>
  <template v-if="canRetryCommissioning">
    <nxt-button
      title="Retry commissioning"
      variant="tertiary"
      icon-name="mdiRedoVariant"
      icon-only
      @click="doRetryCommissioning"
    />
    <nxt-button
      title="Unassign meter"
      variant="tertiary"
      icon-name="mdiLinkVariantRemove"
      icon-only
      @click="doUnassign"
    />
  </template>
  <nxt-button
    v-if="minimalUi"
    title="Toggle test mode"
    variant="tertiary"
    :icon-name="meter.is_test_mode_on ? 'mdiTestTubeOff' : 'mdiTestTube'"
    icon-only
    @click="toggleTestMode"
  />
  <nxt-button
    title="Edit meter details"
    variant="tertiary"
    icon-name="mdiPlaylistEdit"
    icon-only
    @click="openMeterEditModal"
  />
  <nxt-button
    title="Troubleshoot meter"
    variant="tertiary"
    icon-name="mdiMagnifyExpand"
    icon-only
    @click="openMeterTroubleshootModal"
  />
</footer>
</template>

<script>
import { isNil } from 'ramda';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useNxtModal } from '@nxt/components/NxtModal';
import { useEntityStore } from '@/stores/entity';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { restRepo } from '@/repo/restRepo';
import { produceAudit } from '@/lib/produce-audit';

import { NxtPopover } from '@nxt/components';
import { TopUpModal } from '@nxt/components/modals';
import MeterTypeModal from '@/components/Modals/MeterTypeModal/MeterTypeModal.vue';
import PowerLimitModal from '@/components/Modals/PowerLimitModal/PowerLimitModal.vue';
import HpsPowerLimitModal from '@/components/Modals/HpsPowerLimitModal/HpsPowerLimitModal.vue';
import MeterEditModal from '@/components/Modals/MeterEditModal.vue';
import MeterTroubleshootModal from '@/components/Modals/MeterTroubleshootModal.vue';

export default {
  props: {
    meter: {
      type: Object,
      required: true,
    },
    gridFsData: {
      type: Object,
    },
    minimalUi: {
      type: Boolean,
      default: true,
    },
    isLorawan: {
      type: Boolean,
      default: false,
    },
  },

  emits: [ 'refresh' ],

  setup(props, ctx) {
    const router = useRouter();
    const isDualMeterGrid = useEntityStore().gridMeta.uses_dual_meter_setup;
    const grid_id = props.meter.connection.customer.grid.id;

    const cantCommunicate = computed(() => {
      const { last_encountered_issue, gateway } = props.meter;
      return !gateway?.is_online || (last_encountered_issue?.issue_type === 'NO_COMMUNICATION' && last_encountered_issue?.issue_status === 'OPEN');
    });

    /**
     * Advanced options
    **/

    const canRetryCommissioning = computed(() => props.meter.last_install_session?.import?.status === 'SUCCESSFUL' &&
      [ 'PENDING', 'FAILED' ].includes(props.meter.last_install_session.commissioning?.status));

    const doRetryCommissioning = () => restRepo
      .retryCommissioning(props.meter.last_install_session.commissioning.id)
      .then(() => { ctx.emit('refresh'); });

    const doUnassign = () => {
      const confirmed = confirm(`Are you sure you want to unassign meter ${ props.meter.external_reference } from ${ props.meter.connection?.customer?.account?.full_name }'s connection?'`);
      if(confirmed) {
        restRepo.fetcher
          .post(`meters/${ props.meter.id }/unassign`)
          .json()
          .catch(restRepo.unwrapError)
          .then(() => {
            router.push({ path: `/grid/${ grid_id }/meters` });
          })
        ;
      }
    };

    const toggleTestMode = () => supabaseRepo.client
      .from('meters')
      .update({ is_test_mode_on: !props.meter.is_test_mode_on })
      .eq('id', props.meter.id)
      .then(supabaseRepo.handleResponse)
    ;

    const advancedOptions = computed(() => [
      {
        label: 'Clear tamper',
        icon: 'mdiShieldLockOpenOutline',
        command() {
          restRepo
            .createMeterInteraction({
              meter_id: props.meter.id,
              meter_interaction_type: 'CLEAR_TAMPER',
            })
          ;
        },
      },
      isDualMeterGrid && {
        label: 'Set meter type',
        icon: 'mdiMeterElectricOutline',
        command: openMeterTypeModal,
      },

      (isDualMeterGrid || props.meter.is_manual_mode_on) && {
        label: 'Set power limit',
        icon: 'mdiSpeedometer',
        disabled: cantCommunicate.value,
        command: openPowerLimitModal,
      },
      !isDualMeterGrid && {
        label: 'Set HPS power limit',
        icon: 'mdiSpeedometer',
        disabled: cantCommunicate.value || props.meter.is_manual_mode_on,
        command: openHpsPowerLimitModal,
      },
      {
        label: 'Clear credit',
        icon: 'mdiCashRemove',
        disabled: cantCommunicate.value,
        command: () => {
          const confirmed = confirm('Are you sure you want to clear this meter\'s credit? (A task will be sent, it may take a while before credit is set to 0).');
          if(confirmed) {
            restRepo
              .createMeterInteraction({
                meter_id: props.meter.id,
                meter_interaction_type: 'CLEAR_CREDIT',
              })
            ;
          }
        },
      },
      {
        label: `kWh tariff: ${ isNil(props.meter.kwh_tariff) ? 'not set' : ('₦ ' + props.meter.kwh_tariff) }`,
        icon: 'mdiCurrencyUsd',
      },
      {
        label: 'Read voltage',
        icon: 'mdiAlphaVCircleOutline',
        disabled: cantCommunicate.value,
        command()  {
          restRepo
            .createMeterInteraction({
              meter_id: props.meter.id,
              meter_interaction_type: 'READ_VOLTAGE',
            })
          ;
        },
      },
      {
        label: 'Read power',
        icon: 'mdiAlphaWCircleOutline',
        disabled: cantCommunicate.value,
        command()  {
          restRepo
            .createMeterInteraction({
              meter_id: props.meter.id,
              meter_interaction_type: 'READ_POWER',
            })
          ;
        },
      },
      {
        label: 'Read current',
        icon: 'mdiAlphaACircleOutline',
        disabled: cantCommunicate.value,
        command()  {
          restRepo
            .createMeterInteraction({
              meter_id: props.meter.id,
              meter_interaction_type: 'READ_CURRENT',
            })
          ;
        },
      },
      {
        label: 'Read power limit',
        icon: 'mdiHomeLightningBoltOutline',
        disabled: cantCommunicate.value,
        command()  {
          restRepo
            .createMeterInteraction({
              meter_id: props.meter.id,
              meter_interaction_type: 'READ_POWER_LIMIT',
            })
          ;
        },
      },

      // !props.isLorawan && {
      //   label: 'Read power down count',
      //   icon: 'mdiHomeLightningBoltOutline',
      //   disabled: cantCommunicate.value,
      //   command()  {
      //     restRepo
      //       .createMeterInteraction({
      //         meter_id: props.meter.id,
      //         meter_interaction_type: 'READ_POWER_DOWN_COUNT',
      //       })
      //     ;
      //   },
      // },
      // !props.isLorawan && {
      //   label: 'Read error',
      //   icon: 'mdiHomeAlertOutline',
      //   disabled: cantCommunicate.value,
      //   command()  {
      //     restRepo.createMeterInteraction({
      //       meter_id: props.meter.id,
      //       meter_interaction_type: 'READ_SPECIAL_STATUS',
      //     });
      //   },
      // },

      {
        label: 'Unassign meter',
        icon: 'mdiCloseNetworkOutline',
        command: doUnassign,
      },
      {
        label: props.meter.is_on ? 'Send OFF command' : 'Send ON command',
        icon: 'mdiPower',
        disabled: isDualMeterGrid && !props.meter.is_manual_mode_on,
        command() {
          restRepo.createMeterInteraction({
            meter_id: props.meter.id,
            meter_interaction_type: props.meter.is_on ? 'TURN_OFF' : 'TURN_ON',
          });
        },
      },
      {
        label: isDualMeterGrid && props.meter.meter_type === 'FS' ?
          `${ props.meter.is_manual_mode_on ? 'Include in' : 'Exclude from' } FS Control` :
          `${ props.meter.is_manual_mode_on ? 'Dis' : 'En' }able manual mode`,
        icon: props.meter.meter_type === 'FS' ? 'mdiCancel' : 'mdiHandWaveOutline',
        command() {
          const valueToSet = !props.meter.is_manual_mode_on;
          supabaseRepo.client
            .from('meters')
            .update({
              is_manual_mode_on: valueToSet,
              is_manual_mode_on_updated_at: new Date().toISOString(),
            })
            .eq('id', props.meter.id)
            .then(supabaseRepo.handleResponse)
            .then(() => {
              produceAudit(auditMeta => ({
                message: `${ auditMeta.author_name } ${ valueToSet ? 'en' : 'dis' }abled manual mode for meter ${ props.meter.external_reference } in ${ auditMeta.grid_name }`,
                meter_id: props.meter.id,
              }));
            })
          ;
        },
      },
      {
        label: (props.meter.is_test_mode_on ? 'Take out of' : 'Put in') + ' test mode',
        icon: props.meter.is_test_mode_on ? 'mdiTestTubeOff' : 'mdiTestTube',
        command: toggleTestMode,
      },
    ].filter(Boolean));


    /**
     * Modals
    **/

    const nxtModal = useNxtModal();

    const openMeterEditModal = () => {
      nxtModal.open(MeterEditModal, {
        props: {
          header: `Edit Meter ${ props.meter.external_reference } details`,
        },
        data: {
          meter: props.meter,
          grid_id,
        },
      });
    };

    const openTopUpModal = () => {
      nxtModal.open(TopUpModal, {
        props: {
          header: `Top up Meter ${ props.meter.external_reference }`,
        },
        data: {
          receiver: {
            type: 'meter',
            name: `Meter ${ props.meter.external_reference }`,
            walletId: props.meter.wallet.id,
          },
        },
      });
    };

    const openMeterTypeModal = () => {
      nxtModal.open(MeterTypeModal, {
        props: {
          header: `Set meter type for meter ${ props.meter.external_reference }`,
        },
        data: {
          options: {
            meter_type: props.meter.meter_type,
          },
          meter_id: props.meter.id,
        },
      });
    };

    const openPowerLimitModal = () => {
      nxtModal.open(PowerLimitModal, {
        props: {
          header: `Set power limit for meter ${ props.meter.external_reference }`,
        },
        data: {
          options: {
            power_limit_should_be: props.meter.power_limit_should_be,
          },
          meter_id: props.meter.id,
          meter_external_reference: props.meter.external_reference,
        },
      });
    };


    const openHpsPowerLimitModal = () => {
      nxtModal.open(HpsPowerLimitModal, {
        props: {
          header: `Set HPS mode power limit for meter ${ props.meter.external_reference }`,
        },
        data: {
          options: {
            power_limit_hps_mode: props.meter.power_limit_hps_mode,
            should_fs_be_on: props.gridFsData?.should_fs_be_on,
          },
          meter_id: props.meter.id,
          meter_external_reference: props.meter.external_reference,
        },
      });
    };

    const openMeterTroubleshootModal = () => {
      nxtModal.open(MeterTroubleshootModal, {
        props: {
          header: `Troubleshoot meter ${ props.meter.external_reference }`,
        },
        data: {
          meter: props.meter,
          grid_id,
        },
      });
    };

    return {
      canRetryCommissioning,
      doRetryCommissioning,
      doUnassign,
      toggleTestMode,
      advancedOptions,
      openMeterEditModal,
      openTopUpModal,
      openMeterTypeModal,
      openPowerLimitModal,
      openMeterTroubleshootModal,
    };
  },

  components: { NxtPopover },
};
</script>

<style lang="scss">
.nxt-tiered-menu {
  list-style: none;
  padding: 0;

  &__item {
    display: flex;
    width: 100%;
    align-items: center;
    padding: 0.5rem 16px;
    column-gap: 6px;
    color: $nxt-color-placeholder;

    &--button {
      border: none;
      color: $nxt-color-blue-lighter;
      background: none;

      @media (hover: hover) {
        &:hover {
          background-color: $nxt-color-background-light;
        }
      }
    }
  }
}
</style>
