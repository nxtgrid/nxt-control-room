<template>
<div>
  <p v-if="meter.communication_protocol === 'CALIN_LORAWAN'" class="p">
    View this meter in <a
      :href="chirpStackLink"
      target="_blank"
      class="link-inline"
    >Chirpstack</a>
  </p>
  <p v-if="pole" class="p mt-1">
    This meter is on pole <strong>{{ pole.external_reference }}</strong>.
    <template v-if="pole.meters.length > 1">
      Other meters on this pole are:
      <ul>
        <li
          v-for="otherMeter in pole.meters.filter(({ external_reference }) => external_reference !== meter.external_reference)"
          :key="otherMeter.id"
        >
          <router-link
            :to="`/grid/${ grid_id }/meter/${ otherMeter.id }/`"
            class="link-inline"
            target="_blank"
          >
            {{ otherMeter.external_reference }}
          </router-link>
        </li>
      </ul>
    </template>
    <br>
    You can view this meter on the <router-link
      :to="{
        path: `/grid/${ grid_id }/meters/`,
        query: {
          displayMode: 'map',
          mapFocus: meter.pole.location_geom.coordinates,
          mapMetaLayers: [ 'energy_cabins', 'snr_hexbin' ],
        }
      }"
      class="link-inline"
      target="_blank"
    >meters map</router-link> for further inspection.
  </p>
</div>
</template>

<script>
import { ref } from 'vue';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useNxtModal } from '@nxt/components/NxtModal';

export default {
  setup() {
    const modal = useNxtModal();

    const { meter, grid_id } = modal.data;

    const chirpStackLink = `${ import.meta.env.VITE_CHIRPSTACK_BASE_URL }/#/tenants/${ import.meta.env.VITE_CHIRPSTACK_TENANT_ID }/applications/${ import.meta.env.VITE_CHIRPSTACK_APPLICATION_ID }/devices/00000${ meter.external_reference }`;

    // Get all poles for this grid so we can show common issues on a pole
    const pole = ref();
    if(meter.pole) {
      supabaseRepo.client
        .from('poles')
        .select('external_reference, meters(id, external_reference)')
        .eq('id', meter.pole.id)
        .single()
        .then(supabaseRepo.handleResponse)
        .then(poles => { pole.value = poles; })
      ;
    }

    return { meter, grid_id, chirpStackLink, pole };
  },
};
</script>
