<template>
<p v-if="fromExistingMember" class="p">
  This site was submitted by a member of a known organization "{{ author.organization_name }}".
  You can leave this organization as the site's owner or select another below:
</p>
<p v-else class="p">
  This is a publicly submitted site. Please specify if a new organization and member should be created,
  or if we want to file this under an existing organization.
</p>
<form @submit.prevent="doSave">
  <nxt-checkbox
    v-if="!fromExistingMember"
    class="mt-1"
    :label="`Create new organization &quot;${ author.organization_name }&quot;`"
    v-model="createNewOrganization"
  />

  <div
    v-if="fromExistingMember || !createNewOrganization"
    class="nxt-form-column mt-1"
  >
    <label for="org-select">
      {{ fromExistingMember ? 'Organization' : 'Select existing organization instead' }}
    </label>
    <nxt-select
      id="org-select"
      v-model="organizationId"
      :options="organizations"
      option-label="name"
      option-value="id"
      placeholder="Please select an organization"
      required
    />
  </div>

  <nxt-checkbox
    v-if="!fromExistingMember"
    class="mt-1"
    :label="`Invite new member &quot;${ author.full_name }&quot;`"
    v-model="inviteNewMember"
  />

  <nxt-modal-save-cancel-footer :is-disabled="isSaving" save-button-text="Validate" />
</form>
</template>

<script>
import { ref } from 'vue';
import { useToast } from 'vue-toastification';
import { useNxtModal } from '@nxt/components/NxtModal';
import { restRepo } from '@/repo/restRepo';
import { supabaseRepo } from '@/repo/supabaseRepo';

import { NxtSelect, NxtCheckbox } from '@nxt/components/form';
import { NxtModalSaveCancelFooter } from '@nxt/components';

export default {
  setup() {
    const modal = useNxtModal();
    const toast = useToast();

    const organizations = ref([]);
    supabaseRepo.client
      .from('organizations')
      .select('id, name')
      .then(supabaseRepo.handleResponse)
      .then(orgs => {
        organizations.value = orgs;
      })
    ;

    const { prospectId, author } = modal.data;
    const isSaving = ref(false);
    const organizationId = ref(author.organization_id);
    const fromExistingMember = !!author.organization_id;

    const createNewOrganization = ref(!fromExistingMember);
    const inviteNewMember = ref(!fromExistingMember);

    const doSave = async () => {
      isSaving.value = true;

      let organization_id;
      if(createNewOrganization.value) {
        try {
          const newOrg = await supabaseRepo.createOrganization({
            name: author.organization_name,
            formal_name: author.organization_name,
            email: author.email,
          });
          organization_id = newOrg.id;
        }
        catch(err) {
          const title = 'Error creating new organization';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
          isSaving.value = false;
          return;
        }
      }
      else {
        organization_id = organizationId.value;
      }

      if(inviteNewMember.value) {
        try {
          await restRepo.inviteMember({
            email: author.email,
            redirectTo: window.location.origin + '/',
            full_name: author.full_name,
            member_type: 'DEVELOPER',
            organization_id,
          });
        }
        catch(err) {
          const title = 'Error inviting new member';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        }
      }

      try {
        await supabaseRepo.client
          .from('pd_site_submissions')
          .update({ organization_id })
          .eq('id', prospectId)
          .then(supabaseRepo.handleResponse)
        ;
        toast.success('Successfully validated site submission');
        modal.done();
      }
      catch(err) {
        const title = 'Error validating project';
        console.error(title, err);
        toast.error(`${ title }: ${ err.message }`);
      }
      finally {
        isSaving.value = false;
      }
    };

    return { organizations, organizationId, author, isSaving, fromExistingMember, createNewOrganization, inviteNewMember, doSave };
  },

  components: { NxtSelect, NxtCheckbox, NxtModalSaveCancelFooter },
};
</script>
