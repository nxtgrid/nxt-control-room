<template>
<template v-if="pdProspect">
  <div class="card">
    <header class="card-header">
      <h2 class="h2">Site prospect: {{ pdProspect.site_name }}</h2>
    </header>
    <dl class="details-list">
      <dt>Submitter</dt>
      <dd>{{ pdProspect.author_full_name }}</dd>
      <dt>Email</dt>
      <dd>{{ pdProspect.author_email }}</dd>
      <dt>Organization</dt>
      <dd>{{ pdProspect.organizations?.name ?? pdProspect.author_organization_name }}</dd>
    </dl>
    <footer class="card-footer">
      <nxt-button
        size="small"
        variant="danger"
        :disabled="isProcessing"
        @click="confirmDeleteProspect"
      >
        Delete
      </nxt-button>
      <nxt-button
        v-if="prospectStatus === 'UNVETTED'"
        size="small"
        variant="primary"
        :disabled="isProcessing"
        @click="openValidateProspectModal"
        title="Approve this publicly submitted prospect and assign it to an organization"
      >
        Approve & Assign
      </nxt-button>
      <nxt-button
        v-else
        size="small"
        variant="primary"
        :disabled="isProcessing"
        @click="promoteToProject"
      >
        Promote to Project
      </nxt-button>
    </footer>
  </div>

  <div class="card card--no-padding mt-1">
    <template v-if="!editDraftMode">
      <div class="card-map-container">
        <nxt-map
          :geo-grid-location="pdProspect.location_geom"
          :geo-outline="pdProspect.outline_geom"
          :geo-buildings="pdProspect.buildings_geo_flat"
          :geo-poles="pdProspect.poles_geo_flat"
          :geo-distribution-lines="pdProspect.distribution_geo_flat"
          :pole-coverage-radius="pdProspect.meta_geo_flat.pole_coverage_radius"
          :show-pole-coverage="true"
          :add-fullscreen-control="true"
        />
      </div>
      <footer class="card-footer card-map-footer">
        <nxt-button
          size="small"
          class="pull-right"
          @click="editDraftMode = true"
        >
          Adjust draft design
        </nxt-button>
      </footer>
    </template>
    <draft-geo-editor
      v-else
      :prospect="pdProspect"
      @cancel="editDraftMode = false"
      @change="[ fetchProspect(), editDraftMode = false ]"
    />
  </div>

  <div class="card mt-1">
    <header class="card-header">
      <h3 class="h4">Details</h3>
    </header>
    <dl class="details-list">
      <template
        v-for="(value, key) in pdProspect.meta_geo_flat"
        :key="key"
      >
        <dt>{{ snakeCaseToHumanReadable(key) }}</dt>
        <dd>{{ value }}</dd>
        <!-- @HACK :: Hacking total building count in here -->
        <template v-if="key === 'unserved_building_count'">
          <dt>Total building count</dt>
          <dd>{{ pdProspect.meta_geo_flat.served_building_count + pdProspect.meta_geo_flat.unserved_building_count }}</dd>
        </template>
      </template>
      <template
        v-for="(value, key) in pdProspect.site_details"
        :key="key"
      >
        <dt>{{ snakeCaseToHumanReadable(key) }}</dt>
        <dd>{{ value }}</dd>
      </template>
    </dl>
  </div>
</template>
</template>

<script>
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useNxtModal } from '@nxt/components/NxtModal';
import { snakeCaseToHumanReadable } from '@nxt/libraries/primitive-helpers';

import ValidateProspectModal from '@/components/Modals/ValidateProspectModal/ValidateProspectModal.vue';
import DraftGeoEditor from '@/components/DraftGeoEditor.vue';
import { NxtMap } from '@nxt/components/maps';

export default {
  setup() {
    const route = useRoute();
    const router = useRouter();
    const toast = useToast();
    const uiStore = useDashboardUiStore();
    const nxtModal = useNxtModal();

    const pdProspect = ref();
    const isProcessing = ref(false);
    const editDraftMode = ref(false);

    const prospectStatus = computed(() => {
      if(!pdProspect.value.organization_id) return 'UNVETTED';
      return 'VALIDATED';
    });

    const fetchProspect = () => supabaseRepo.client
      .from('pd_site_submissions')
      .select('*, organizations(name)')
      .maybeSingle()
      .eq('id', route.params.prospectId)
      .then(supabaseRepo.handleResponse)
      .then(prospect => {
        pdProspect.value = prospect;
        return prospect;
      })
    ;
    fetchProspect().then(prospect => {
      const label = prospect.site_name;
      uiStore.addBreadCrumbs([ { label } ]);
      uiStore.setPageTitle(`Prospect ${ label }`);
    });

    const deleteProspect = () => {
      isProcessing.value = true;

      return supabaseRepo.client
        .from('pd_site_submissions')
        .update({ deleted_at: new Date() })
        .eq('id', route.params.prospectId)
        .then(supabaseRepo.handleResponse)
        .catch(err => {
          const title = 'Error deleting prospect';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
      ;
    };

    const confirmDeleteProspect = () => {
      const confirmed = confirm('Are you sure you want to delete this site prospect?');
      if(confirmed) deleteProspect().then(() => {
        toast.success('Successfully deleted site prospect.');
        router.push('/pd-pipeline/');
      });
    };

    const openValidateProspectModal = () => {
      nxtModal.open(ValidateProspectModal, {
        props: {
          header: `Validate ${ pdProspect.value.site_name }`,
        },
        data: {
          prospectId: route.params.prospectId,
          author: {
            full_name: pdProspect.value.author_full_name,
            email: pdProspect.value.author_email,
            organization_name: pdProspect.value.author_organization_name,
            organization_id: pdProspect.value.author_organization_id,
          },
        },
        onDone: fetchProspect,
      });
    };

    const generateDynamicQuote = () => {
      alert('Generate Dynamic Quote!!');
    };

    const promoteToProject = async () => {
      isProcessing.value = true;

      let siteId;

      try {
        await supabaseRepo.client
          .from('pd_sites')
          .insert({
            organization_id: pdProspect.value.organization_id,
            name: pdProspect.value.site_name,
            location_geom: pdProspect.value.location_geom,
            outline_geom: pdProspect.value.outline_geom,
          })
          .select('id').maybeSingle()
          .then(supabaseRepo.handleResponse)
          .then(({ id }) => { siteId = id; })
        ;
        await deleteProspect();
        toast.success(`Successfully moved ${ pdProspect.value.site_name } into the projects pipeline.`);
        router.push(`/pd/site/${ siteId }`);
      }
      catch(err) {
        const title = 'Error moving to project pipeline';
        console.error(title, err);
        toast.error(`${ title }: ${ err.message }`);
      }
      finally {
        isProcessing.value = false;
      }
    };

    return { pdProspect, prospectStatus, fetchProspect, isProcessing, editDraftMode, snakeCaseToHumanReadable, confirmDeleteProspect, openValidateProspectModal, generateDynamicQuote, promoteToProject };
  },

  components: { NxtMap, DraftGeoEditor },
};
</script>

<style lang="scss">
.card-map-container {
  height: 300px;
}
.card-map-footer {
  margin-top: 0;
  padding: 1rem 16px;
}
</style>
