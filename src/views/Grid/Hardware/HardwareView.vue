<template>
<div class="grid-3">
  <section class="card grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">
        Hardware operations
      </h2>
    </header>
    <nav class="block-link-list">
      <ul>
        <li>
          <router-link
            :to="`/grid/${ gridId }/scans/`"
            class="block-link-list__link"
          >
            <mdi-icon
              name="mdiChartBoxOutline"
              class="block-link-list__icon"
            />
            Meter scans
            <mdi-icon name="mdiArrowRight" class="block-link-list__arrow"/>
          </router-link>
        </li>
        <li>
          <router-link
            :to="`/grid/${ gridId }/meter-interaction-queue/`"
            class="block-link-list__link"
          >
            <mdi-icon
              name="mdiTrayFull"
              class="block-link-list__icon"
            />
            Meter interaction queue
            <mdi-icon name="mdiArrowRight" class="block-link-list__arrow"/>
          </router-link>
        </li>
        <li>
          <router-link
            :to="`/grid/${ gridId }/devices/`"
            class="block-link-list__link"
          >
            <mdi-icon
              name="mdiMeterElectricOutline"
              class="block-link-list__icon"
            />
            Devices
            <mdi-icon name="mdiArrowRight" class="block-link-list__arrow"/>
          </router-link>
        </li>
      </ul>
    </nav>
  </section>

  <section class="card card--with-table grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">Gateways</h2>
      <nxt-button
        title="Add a Gatewat"
        icon-name="mdiPlusNetworkOutline"
        icon-only
        @click="openAddGatewayModal"
        class="pull-right"
      />
    </header>
    <nxt-table
      provider="raw-data"
      :data-entries="gateways"
      :columns="gatewayColumns"
      :row-link-generator="createGatewayLink"
      :disable-row-if="disableRowBasedOnHardwareImport"
      variant="in-card"
      :pagination="false"
      :data-loading="isLoadingGateways"
    />
  </section>

  <section class="card card--with-table grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">Routers</h2>
      <nxt-button
        title="Add a router"
        icon-name="mdiPlusNetworkOutline"
        icon-only
        @click="openAddRouterModal"
        class="pull-right"
      />
    </header>
    <nxt-table
      provider="raw-data"
      :data-entries="routers"
      :columns="routerColumns"
      :row-link-generator="createRouterLink"
      variant="in-card"
      :pagination="false"
      :data-loading="isLoadingRouters"
    />
  </section>

  <section v-if="mppts" class="card card--with-table grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">MPPTs</h2>
      <router-link class="link-inline text-bold pull-right" :to="`/grid/${ gridId }/mppts/`">
        See all
      </router-link>
    </header>
    <nxt-table
      provider="raw-data"
      :data-entries="mppts"
      :columns="mpptColumns"
      :row-link-generator="createMpptLink"
      variant="in-card"
      :pagination="false"
      :data-loading="isLoadingMppts"
    />
  </section>
</div>
</template>
<script>
import { onBeforeUnmount, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useNxtModal } from '@nxt/components/NxtModal';
import { useEntityStore } from '@/stores/entity';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { disableRowBasedOnHardwareImport } from '@/lib/interaction-helpers';
import { compoundInstallStatus } from '@nxt/libraries/metering-helpers';

import { NxtTable } from '@nxt/components';
import AddGatewayModal from '@/components/Modals/AddGatewayModal/AddGatewayModal.vue';

export default {
  setup() {
    useDashboardUiStore().addBreadCrumbs([ { label: 'Hardware' } ]);
    const route = useRoute();
    const nxtModal = useNxtModal();
    const { gridId } = route.params;
    const entityStore = useEntityStore();


    /**
     * Gateways
    **/

    const isLoadingGateways = ref(true);
    const gateways = ref([]);
    const createGatewayLink = data => `/grid/${ gridId }/gateway/${ data.id }/`;

    const fetchGateways = async () => {
      isLoadingGateways.value = true;
      const _gateways = await supabaseRepo.client
        .from('dcus')
        .select(`
          id,
          external_reference,
          is_online,
          is_online_updated_at,
          last_online_at,
          queue_buffer_length,
          last_install_session:last_metering_hardware_install_session_id(
            import:last_metering_hardware_import_id(
              operation:metering_hardware_import_operation,
              status:metering_hardware_import_status
            )
          ),
          meters(count)
        `)
        .eq('grid_id', gridId)
        .order('external_reference')
        .then(supabaseRepo.handleResponse)
        .then(gateways => gateways.map(({ meters, last_install_session, ...gateway }) => ({
          ...gateway,
          last_install_session,
          install_status: compoundInstallStatus(true, last_install_session?.import?.status),
          meter_count: meters[0].count,
          load: 0,
        })))
      ;

      gateways.value = _gateways;
      await updateGatewayLoads();
      isLoadingGateways.value = false;
    };

    fetchGateways();

    const fetchGatewayLoad = id => supabaseRepo.client
      .from('meter_interactions')
      .select(`
        meter_interaction_status,
        meter:meters!inner()
      `, { count: 'exact', head: true })
      .eq('meter.dcu_id', id)
      .in('meter_interaction_status', [ 'DEFERRED', 'QUEUED', 'PROCESSING' ])
      .then(supabaseRepo.handleResponse)
      .then(res => res?.count ?? 0)
    ;

    const updateGatewayLoads = async () => {
      isLoadingGateways.value = true;
      await Promise.all(gateways.value.map(async gateway => {
        gateway.load = await fetchGatewayLoad(gateway.id);
      }));
      isLoadingGateways.value = false;
    };

    const gatewayLoadsInterval = setInterval(updateGatewayLoads, 10000);

    const gatewayColumns = [
      {
        field: 'external_reference',
        header: 'Gateway id',
        createLink: createGatewayLink,
      },
      {
        field: 'meter_count',
        header: 'Meter count',
      },
      {
        field: 'install_status',
        header: 'Status',
        component: 'MeteringHardwareStatus',
        hardwareType: 'Gateway',
      },
      {
        field: 'load',
        header: 'Load',
        component: 'SickGatewayLoadStatus',
      },
      {
        field: 'last_online_at',
        header: 'Last online at',
        component: 'DateTime',
      },
      {
        field: 'is_online_updated_at',
        header: 'Status updated at',
        component: 'DateTime',
      },
    ];

    const openAddGatewayModal = () => {
      nxtModal.open(AddGatewayModal, {
        props: {
          header: 'Add Gateway',
        },
        data: {
          grid_id: gridId,
        },
        onDone: fetchGateways,
      });
    };


    /**
     * Other hardware
    **/

    const isLoadingRouters = ref(true);
    const isLoadingMppts = ref(true);
    const routers = ref([]);
    const mppts = ref([]);

    const createMpptLink = data => `/grid/${ gridId }/mppt/${ data.id }/`;
    const createRouterLink = data => `/grid/${ gridId }/router/${ data.id }/`;

    supabaseRepo.client
      .from('routers')
      .select('id, external_reference, is_online, is_online_updated_at')
      .eq('grid_id', gridId)
      .order('external_reference')
      .then(supabaseRepo.handleResponse)
      .then(_routers => {
        isLoadingRouters.value = false;
        routers.value = _routers;
      })
    ;

    if(entityStore.gridMeta.is_generation_managed_by_nxt_grid) {
      supabaseRepo.client
        .from('mppts')
        .select('id, external_reference, azimuth, kw, tilt')
        .eq('grid_id', gridId)
        .is('deleted_at', null)
        .order('external_reference')
        .then(supabaseRepo.handleResponse)
        .then(_mppts => {
          isLoadingMppts.value = false;
          mppts.value = _mppts;
        })
      ;
    }
    else { isLoadingMppts.value = false; mppts.value = undefined; }

    const openAddRouterModal = () => {
      alert('Routers are automatically added by our back-end when they\'re registered with ZeroTier.');
    };

    const routerColumns = [
      {
        field: 'external_reference',
        header: 'Router id',
        createLink: createRouterLink,
      },
      {
        field: 'is_online',
        header: 'Online',
        component: 'OnOff',
      },
      {
        field: 'is_online_updated_at',
        header: 'Status updated at',
        component: 'DateTime',
      },
    ];

    const mpptColumns = [
      {
        field: 'external_reference',
        header: 'MPPT id',
        createLink: createMpptLink,
      },
      {
        field: 'azimuth',
        header: 'Azimuth',
      },
      {
        field: 'tilt',
        header: 'Tilt',
      },
      {
        field: 'kw',
        header: 'kW',
      },
    ];

    onBeforeUnmount(() => {
      clearInterval(gatewayLoadsInterval);
    });

    return {
      gridId,
      isLoadingGateways,
      gateways,
      gatewayColumns,
      createGatewayLink,
      openAddGatewayModal,
      isLoadingRouters,
      isLoadingMppts,
      routers,
      mppts,
      routerColumns,
      mpptColumns,
      createMpptLink,
      createRouterLink,
      openAddRouterModal,
      disableRowBasedOnHardwareImport,
    };
  },

  components: { NxtTable },
};
</script>
