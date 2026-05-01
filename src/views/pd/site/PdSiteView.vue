<template>
<template v-if="pdSite">
  <div class="cards-50-50">
    <div class="card card--stretch-vertical">
      <header class="card-header">
        <h2 class="h2">
          {{ pdSite.name }}
          -
          <router-link
            class="link-inline"
            :to="`/organization/${ pdSite.organization.id }`"
          >
            {{ pdSite.organization.name }}
          </router-link>
        </h2>
      </header>
      <footer class="card-footer">
        <nxt-button
          v-if="!pdSite.operations_grid_id"
          size="small"
          class="pull-right"
          @click="doPromote"
          :disabled="isPromoting"
        >
          Create operations grid
        </nxt-button>
      </footer>
    </div>
    <div class="card card--no-padding cards-50-50__map overflow-hidden">
      <nxt-map
        :geo-grid-location="pdSite.location_geom"
        :geo-outline="pdSite.outline_geom"
      />
    </div>
  </div>
  <section class="card mt-1">
    <header class="card-header">
      <h2 class="h2">Tasks</h2>
    </header>
    <pd-template-choice
      v-if="!pdSite.pd_flow_id"
      :site-id="siteId"
      @flow-created="fetchProjectData"
    />
    <div v-else-if="actions.length" class="grid-3">
      <pd-action-card
        v-for="action in actions"
        :key="action.key"
        :action="action"
      />
    </div>
    <p v-else>No tasks have been assigned to this project.</p>
  </section>
</template>
<template v-else>
  <div class="cards-50-50">
    <div class="scc scc-card"></div>
    <div class="scc scc-card cards-50-50__map"></div>
  </div>
  <div class="scc scc-card mt-1"></div>
</template>
</template>

<script>
import { ref } from 'vue';
import { useToast } from 'vue-toastification';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useRoute } from 'vue-router';

import { NxtMap } from '@nxt/components/maps';
import PdActionCard from '@/components/pd/PdActionCard.vue';
import PdTemplateChoice from '@/components/pd/PdTemplateChoice.vue';

export default {
  setup() {
    const route = useRoute();
    const uiStore = useDashboardUiStore();
    const toast = useToast();
    const { siteId } = route.params;

    const pdSite = ref();
    const actions = ref([]);

    const fetchProjectData = () => supabaseRepo
      .getPdSite(siteId)
      .then(site=> { pdSite.value = site; })
    ;

    const fetchProjectActions = async () => {
      if(!pdSite.value.pd_flow_id) return;
      const { pd_actions = [] } = await supabaseRepo.getPdFlowActions(pdSite.value.pd_flow_id);
      actions.value = pd_actions;
      // const uncompletedActionKeys = pd_actions
      //   .filter(({ status }) => status !== 'COMPLETED')
      //   .map(({ key }) => key)
      // ;
      // actions.value = pd_actions.map(action => {
      //   const completeToUnlock = action.depends_on
      //     .filter(key => uncompletedActionKeys.includes(key))
      // // .filter(({ key }) => uncompletedActionKeys.includes(key))
      // // .map(({ text }) => text)
      // ;
      //   return { ...action, completeToUnlock/* , typeDescription: 'Upload document' */ };
      // });
    };

    fetchProjectData().then(() => {
      const label = pdSite.value.name;
      uiStore.addBreadCrumbs([ { label } ]);
      uiStore.setPageTitle(`Project ${ label }`);
      fetchProjectActions();
    });


    /**
     * Promote to operations grid
    **/

    const isPromoting = ref(false);
    const doPromote = async () => {
      const confirmed = confirm(`You are about to promote ${ pdSite.value?.name } to an actual, (soon to be) operational grid. Please confirm.`);
      if(confirmed) {
        isPromoting.value = true;
        try {
          const newGrid = await supabaseRepo.client
            .from('grids')
            .insert({
              name: pdSite.value.name,
              organization_id: pdSite.value.organization.id,
              location_geom: pdSite.value.location_geom,
            })
            .select('id')
            .maybeSingle()
            .then(supabaseRepo.handleResponse)
          ;
          await supabaseRepo.client
            .from('pd_sites')
            .update({ operations_grid_id: newGrid.id })
            .eq('id', siteId)
            .then(supabaseRepo.handleResponse)
          ;
          toast.success('Successfully created new grid');
          fetchProjectData();
        }
        catch(err) {
          const title = 'Error creating grid';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        }
        finally {
          isPromoting.value = false;
        }
      }
    };

    return { siteId, pdSite, actions, fetchProjectData, doPromote, isPromoting };
  },

  components: { NxtMap, PdActionCard, PdTemplateChoice },
};

// var _actions = [
//   {
//     title: 'Exclusivity Agreement',
//     status: 'COMPLETED',
//     type: 'UPLOAD', // external, upload, template
//     latest_document: {
//       url: 'https://google.com',
//       title: 'Exclusivity Agreement Test Site',
//     },
//     key: 'exclusivity_agreement',
//     depends_on: [],
//   },
//   {
//     title: 'DisCo Statement',
//     status: 'PENDING',
//     type: 'UPLOAD',
//     latest_document: null,
//     key: 'disco_statement',
//     depends_on: [],
//   },
//   {
//     title: 'Minutes of Community Engagement',
//     status: 'PENDING',
//     type: 'UPLOAD',
//     latest_document: null,
//     key: 'minutes_community',
//     depends_on: [ {
//       key: 'disco_statement',
//       text: 'A signed DisCo statement',
//     } ],
//   },
// ];
</script>

<style lang="scss">
.card--stretch-vertical {
  display: flex;
  flex-direction: column;

  .card-footer {
    margin-top: auto;
  }
}
</style>
