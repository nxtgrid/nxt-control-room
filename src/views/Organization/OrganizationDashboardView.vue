<template>
<div
  v-if="organization"
  class="grid-3"
>
  <section class="card grid-3__2-columns">
    <header class="card-header">
      <h1 class="h2">
        {{ organization.name }}
      </h1>
    </header>
    <p>
      Email: {{ organization.email }}
    </p>
    <br>
    <p>
      Current balance: ₦ {{ organization.wallet.balance }}
    </p>
    <footer class="card-footer">
      <template v-if="!isNxtGrid">
        <nxt-button
          size="small"
          icon-name="mdiCurrencyUsd"
          @click="openTopUpModal"
        >
          Top-up developer wallet
        </nxt-button>
        <nxt-button
          size="small"
          icon-name="mdiCurrencyUsdOff"
          @click="openWithdrawModal"
        >
          Withdraw from developer wallet
        </nxt-button>
      </template>
      <nxt-button
        size="small"
        @click="openEditOrganizationModal"
      >
        Edit details
      </nxt-button>
    </footer>
  </section>

  <section class="card card--with-table grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">Members</h2>
      <nxt-button
        title="Add a member"
        class="pull-right"
        icon-name="mdiAccountPlusOutline"
        icon-only
        @click="openAddOrEditMemberModal()"
      />
    </header>
    <nxt-table
      provider="raw-data"
      :data-entries="members"
      :columns="membersColumns"
      :on-edit-click="openAddOrEditMemberModal"
      :pagination="false"
      variant="in-card"
    />
  </section>

  <section class="card card--with-table grid-3__3-columns">
    <header class="card-header">
      <h2 class="h2">Latest transactions</h2>
      <router-link
        class="link-inline text-bold pull-right"
        :to="currentPath + 'transactions/'"
      >
        See all
      </router-link>
    </header>
    <transactions-table
      :organization_id="organization.id"
      :show-reference="true"
      :static-limit="10"
    />
  </section>
</div>

</template>

<script>
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useNxtModal } from '@nxt/components/NxtModal';
import { useEntityStore } from '@/stores/entity';
import { useAccountStore } from '@nxt/libraries/api-connection';
import { pollWhileComparing } from '@nxt/libraries/utilities';
import { NXT_ORG_ID } from '@nxt/libraries/constants';

import { NxtTable } from '@nxt/components';
import { TransactionsTable } from '@nxt/components/tables';
import { TopUpModal, WithdrawModal, AddOrEditMemberModal } from '@nxt/components/modals';
import EditOrganizationModal from '@/components/Modals/EditOrganizationModal/EditOrganizationModal.vue';

export default {
  setup() {
    const route = useRoute();
    const nxtModal = useNxtModal();
    const entityStore = useEntityStore();
    const accountStore = useAccountStore();

    const organizationId = parseInt(route.params.organizationId);
    const isNxtGrid = organizationId === NXT_ORG_ID;
    const organization = ref();
    const members = ref([]);
    const accountBalance = computed(() => organization.value.wallet?.balance ?? 0);

    const currentPath = computed(() =>
      `/organization/${ organizationId }/`);

    const fetchOrganizationData = () => {
      // Also fetch 'my profile' to ensure latest global organization wallet
      accountStore.fetchMyProfile();
      supabaseRepo.client
        .from('organizations')
        .select(`
          id,
          name,
          email,
          epicollect_contract_survey_client_id,
          epicollect_contract_survey_secret,
          epicollect_contract_survey_slug,
          developer_group_telegram_chat_id,
          wallet:wallets!organization_id(
            id,
            balance
          )
        `)
        .eq('id', organizationId)
        .maybeSingle()
        .then(supabaseRepo.handleResponse)
        .then(_org => { organization.value = _org; })
      ;
    };
    fetchOrganizationData();

    const fetchMembers = () => supabaseRepo.client
      .from('accounts')
      .select(`
        id,
        full_name,
        email,
        telegram_id,
        telegram_link_token,
        member:members(
          id,
          member_type,
          training_level,
          subscribed_to_telegram_revenue_notifications,
          hidden,
          busy_commissioning:grids!busy_commissioning_id(
            id,
            name
          )
        )
      `)
      .eq('organization_id', organizationId)
      .is('deleted_at', null)
      .not('member', 'is', null)
      .order('full_name')
      .then(supabaseRepo.handleResponse)
      .then(_accounts => {
        // We fetch account with member, then swap it to member with account
        members.value = _accounts.map(({ member, ...rest }) => ({
          ...member,
          account: rest,
        }));
      })
    ;
    fetchMembers();

    const openTopUpModal = () => {
      nxtModal.open(TopUpModal, {
        props: {
          header: `Top up ${ organization.value.name }'s wallet`,
        },
        data: {
          receiver: {
            type: 'organization',
            name: organization.value.name,
            walletId: organization.value.wallet.id,
          },
        },
        onDone: () => {
          pollWhileComparing(fetchOrganizationData, accountBalance);
        },
      });
    };

    const openWithdrawModal = () => {
      nxtModal.open(WithdrawModal, {
        props: {
          header: `Withdraw from ${ organization.value.name }'s wallet`,
        },
        data: {
          sender: {
            type: 'organization',
            name: organization.value.name,
            walletId: organization.value.wallet.id,
            balance: organization.value.wallet.balance,
          },
        },
        onDone: () => {
          pollWhileComparing(fetchOrganizationData, accountBalance);
        },
      });
    };

    const openEditOrganizationModal = () => {
      nxtModal.open(EditOrganizationModal, {
        props: {
          header: `Edit ${ organization.value.name } details`,
        },
        data: { organization },
        onDone: fetchOrganizationData,
      });
    };

    const openAddOrEditMemberModal = member => {
      nxtModal.open(AddOrEditMemberModal, {
        props: {
          header: (member ? 'Update' : 'Add') + ' member',
        },
        data: {
          organization_id: organization.value.id,
          grids: entityStore.organizationMeta.grids,
          member,
        },
        onDone: fetchMembers,
      });
    };

    const membersColumns = [
      {
        field: 'account.full_name',
        header: 'Full name',
      },
      {
        field: 'account.email',
        header: 'Email',
        style: 'word-break: break-word;',
      },
      {
        field: 'member_type',
        header: 'Role',
        component: 'FormatText',
      },
      {
        field: 'busy_commissioning.name',
        header: 'Using Sphinx for',
      },
      {
        hasEdit: true,
        editIcon: 'mdiAccountEditOutline',
      },
    ];

    return {
      isNxtGrid,
      organization,
      members,
      currentPath,
      membersColumns,
      openTopUpModal,
      openWithdrawModal,
      openEditOrganizationModal,
      openAddOrEditMemberModal,
    };
  },

  components: { NxtTable, TransactionsTable },
};
</script>
