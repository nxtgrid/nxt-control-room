<template>
<header class="card-header">
  <h1 class="h2 h2--flexed">
    <star-button
      :is-starred="meter.is_starred"
      @click="toggleStar(meter)"
    />
    Meter {{ meter.external_reference }}
    <click-to-copy
      :source="meter.external_reference"
      :has-border="false"
      feedback="Copied meter number!"
    />
    <template v-if="meter.nickname">
      ({{ meter.nickname }})
    </template>
    <span v-if="isDualMeterGrid" class="meter-phase">
      {{ meter.meter_type }}
      <template v-if="meter.meter_type === 'FS'">
        {{ METER_PHASE_MAP[meter.meter_phase] }}
      </template>
    </span>
    <span v-else class="meter-phase">
      {{ COMMUNICATION_PROTOCOL_MAP[meter.communication_protocol] }}
      <template v-if="meter.meter_phase === 'THREE_PHASE'">
        Three-phase
      </template>
    </span>
    -
    <router-link
      class="link-inline"
      :to="customerLink"
    >
      {{ meter.connection?.customer?.account?.full_name }}
    </router-link>
    <span
      v-if="meter.connection?.customer?.lives_primarily_in_the_community === false"
      class="text-small text-regular"
    >
      (Lives outside the community)
    </span>
  </h1>
</header>
</template>

<script>
import { computed } from 'vue';
import { useEntityStore } from '@/stores/entity';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { COMMUNICATION_PROTOCOL_MAP, METER_PHASE_MAP } from '@nxt/libraries/format-maps';

import { ClickToCopy } from '@nxt/components';
import StarButton from '@/components/StarButton/StarButton.vue';

export default {
  props: {
    meter: {
      type: Object,
      required: true,
    },
  },

  setup(props) {
    const isDualMeterGrid = useEntityStore().gridMeta.uses_dual_meter_setup;

    const customerLink = computed(() => {
      const customerId = props.meter.connection?.customer?.id;
      if(!customerId) return '';
      return `/grid/${ props.meter.connection.customer.grid.id }/customer/${ customerId }`;
    });

    const toggleStar = meter => supabaseRepo.client
      .from('meters')
      .update({ is_starred: !meter.is_starred })
      .eq('id', meter.id)
      .select('is_starred')
      .single()
      .then(supabaseRepo.handleResponse)
      .then(({ is_starred }) => {
        // Inline update without refetch
        meter.is_starred = is_starred;
      })
      .catch(err => { console.error(err); })
    ;

    return { COMMUNICATION_PROTOCOL_MAP, METER_PHASE_MAP, isDualMeterGrid, customerLink, toggleStar };
  },

  components: { ClickToCopy, StarButton },
};
</script>

<style lang="scss">
.meter-phase {
  color: $nxt-color-blue;
  padding: 0.25rem 12px;
  background-color: $nxt-color-background-light;
  border-radius: 1.25rem;
}
</style>
