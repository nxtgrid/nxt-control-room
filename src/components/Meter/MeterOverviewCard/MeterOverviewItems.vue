<template>
<ul class="mini-cards">
  <li>
    <div class="mini-card">
      <dl class="mini-card__list">
        <dt>Status</dt>
        <dd class="text-fat">
          <template v-if="installingStatus">
            {{ installingStatus }}
          </template>
          <template v-else>
            {{ meter.is_on ? 'ON' : 'OFF' }}
            <span
              style="font-size: 0.875rem;"
              v-if="meter.power_limit === 0"
            >
              (No power limit)
            </span>
            <template v-else>
              ({{ meter.power_limit + 'W' }})
            </template>
          </template>
          <span
            v-if="meter.is_manual_mode_on"
            class="text-error meter-special-mode"
          >
            <mdi-icon :scale="16" name="mdiHandWaveOutline"/>
            In manual mode
          </span>
          <span
            v-if="meter.is_test_mode_on"
            class="text-highlight meter-special-mode"
          >
            <mdi-icon :scale="16" name="mdiTestTube"/>
            In test mode
          </span>
        </dd>
      </dl>
      <p class="mini-card__footer">
        {{ installingStatus ? 'Provisioning' : `Updated ${ timeAgo(meter.is_on_updated_at) }` }}
      </p>
      <!-- <p class="mini-card__pill">{{ COMMUNICATION_PROTOCOL_MAP[meter.communication_protocol] }}</p> -->
    </div>
  </li>
  <li v-if="meter.gateway">
    <div class="mini-card">
      <dl class="mini-card__list">
        <dt style="display: flex; align-items: center;">
          Gateway {{ formatGatewayRef(meter.gateway.external_reference) }}
          <click-to-copy
            :source="meter.gateway.external_reference"
            :has-border="false"
            feedback="Copied gateway number!"
            style="margin-block: -2px; margin-left: 2px"
          />
        </dt>
        <dd v-if="meter.gateway.is_online" class="text-fat">
          Online
        </dd>
        <dd v-else class="text-bold">
          {{ `Offline since ${ prettyDate(meter.gateway.last_online_at) }` }}
        </dd>
      </dl>
      <p class="mini-card__footer">
        Checked {{ timeAgo(meter.gateway.is_online_updated_at) }}
      </p>
    </div>
  </li>
  <template v-if="!installingStatus">
    <li>
      <div class="mini-card">
        <dl class="mini-card__list">
          <dt>Balance</dt>
          <dd class="text-fat">₦ {{ meter.balance?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}</dd>
        </dl>
        <p class="mini-card__footer">
          Checked {{ timeAgo(meter.balance_updated_at) }}
        </p>
      </div>
    </li>
    <li>
      <div class="mini-card">
        <dl class="mini-card__list">
          <dt>Credit</dt>
          <dd class="text-fat">{{ meter.kwh_credit_available.toLocaleString(undefined, { maximumFractionDigits: 2 }) }}kWh</dd>
        </dl>
        <p class="mini-card__footer">
          Checked {{ timeAgo(meter.kwh_credit_available_updated_at) }}
        </p>
      </div>
    </li>
    <li v-if="isDualMeterGrid && meter.meter_type === 'FS'">
      <div class="mini-card">
        <dl class="mini-card__list">
          <dt>FS Control</dt>
          <dd>
            <span class="text-bold">
              Meter is {{ meter.is_manual_mode_on ? 'excluded from' : 'included in' }} FS control
            </span>
            <template v-if="!meter.is_manual_mode_on && isNotNil(gridFsData.should_fs_be_on) && meter.is_on !== gridFsData.should_fs_be_on">
              (FS is attempting to switch {{ gridFsData.should_fs_be_on ? 'on' : 'off' }})
            </template>
          </dd>
        </dl>
        <p class="mini-card__footer">
          Checked {{ timeAgo(gridFsData.is_fs_on_updated_at) }}
        </p>
      </div>
    </li>
  </template>
  <li v-if="meter.connection_metrics">
    <div class="mini-card">
      <dl class="mini-card__list">
        <dt>
          Connection metrics
        </dt>
        <dd class="text-bold">
          SNR: <span :class="inferSnrColor(meter.connection_metrics.snr)">{{ meter.connection_metrics.snr }}dB</span>
          RSSI: <span :class="inferRssiColor(meter.connection_metrics.rssi)">{{ meter.connection_metrics.rssi }}dBm</span>
        </dd>
      </dl>
      <p class="mini-card__footer">
        Checked {{ timeAgo(meter.connection_metrics.updated_at) }}
      </p>
    </div>
  </li>
  <li v-if="issue">
    <div class="mini-card mini-card--warn">
      <dl class="mini-card__list">
        <dt style="display: flex; column-gap: 2px;">
          Issue
          <nxt-button
            v-if="issue.link"
            style="margin-block: -2px;"
            variant="no-bg"
            icon-name="mdiOpenInNew"
            icon-only
            :href="issue.link"
            target="_blank"
            size="tiny"
          />
        </dt>
        <dd class="text-bold">{{ issue.text }}</dd>
      </dl>
      <p class="mini-card__footer">
        Created {{ timeAgo(meter.last_encountered_issue.started_at) }}
      </p>
    </div>
  </li>
</ul>
</template>

<script>
import { computed } from 'vue';
import { isNotNil } from 'ramda';
import { prettyLocalizedDateTime } from '@nxt/libraries/date-helpers';
import { timeAgo } from '@nxt/libraries/date-helpers';
import { useEntityStore } from '@/stores/entity';
import { ISSUES_MAP } from '@nxt/libraries/format-maps';
import { compoundInstallStatusPretty } from '@nxt/libraries/metering-helpers';

import { ClickToCopy } from '@nxt/components';

const { VITE_JIRA_URL } = import.meta.env;

export default {
  props: {
    meter: {
      type: Object,
      required: true,
    },
    gridFsData: {
      type: Object,
      required: true,
    },
    isLorawan: {
      type: Boolean,
      default: false,
    },
  },

  setup(props) {
    const entityStore = useEntityStore();
    const isDualMeterGrid = entityStore.gridMeta.uses_dual_meter_setup;
    const timezone = entityStore.gridMeta.timezone;
    const prettyDate = prettyLocalizedDateTime(timezone);

    const installingStatus = computed(() => compoundInstallStatusPretty(
      props.meter.last_install_session?.import?.status,
      props.meter.last_install_session?.commissioning?.status,
    ));

    // @TODO :: temporary until deprecation
    const powerLimitIssues = [ 'POWER_LIMIT_BAD_CONFIGURATION', 'UNEXPECTED_POWER_LIMIT' ];
    const meterStateIssues = [ 'METER_STATE_BAD_CONFIGURATION', 'UNEXPECTED_METER_STATUS' ];

    const issue = computed(() => {
      if(installingStatus.value) return null;
      const lastIssue = props.meter?.last_encountered_issue;
      if(lastIssue?.issue_status !== 'OPEN') return null;
      const { issue_type, external_reference } = lastIssue;
      const issue = {
        text: '',
        link: external_reference ? (VITE_JIRA_URL + external_reference) : null,
      };

      if (powerLimitIssues.includes(issue_type))
        issue.text = `Power limit expected to be ${ props.meter.power_limit_should_be ?? '- '  }W`;
      else if (meterStateIssues.includes(issue_type))
        issue.text = `Meter should be ${ (props.meter.should_be_on) ? 'ON' : 'OFF' }`;
      else
        issue.text = ISSUES_MAP[issue_type]?.short || issue_type;

      return issue;
    });

    const formatGatewayRef = gatewayRef => props.isLorawan ? gatewayRef.slice(-4) : gatewayRef;

    const inferSnrColor = snr => {
      if (snr >= -4) return 'text-success'; // clean signal
      else if (snr >= -10) return 'text-warn'; // moderate noise
      else return 'text-error'; // poor signal quality
    };

    const inferRssiColor = rssi => {
      if (rssi >= -110) return 'text-success'; // strong signal
      else if (rssi >= -120) return 'text-warn'; // acceptable signal
      else return 'text-error'; // weak signal
    };


    return { isDualMeterGrid, prettyDate, installingStatus, issue, formatGatewayRef, inferSnrColor, inferRssiColor, isNotNil, timeAgo };
  },

  components: { ClickToCopy },
};
</script>

<style lang="scss">
.meter-special-mode {
  font-size: 0.75rem;
  line-height: 1;
  display: flex;
  align-items: center;
  column-gap: 2px;
}
</style>
