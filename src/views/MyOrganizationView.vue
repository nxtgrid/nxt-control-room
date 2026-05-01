<template>
<div class="grid-3 mb-1">
  <section class="card">
    <header class="card-header">
      <h1 class="h2">
        {{ accountStore.myProfile.organization.name }}
      </h1>
    </header>
    <p>
      Current balance: ₦ {{ accountStore.myProfile.primary_wallet.balance }}
    </p>
    <footer class="card-footer">
      <nxt-button
        size="small"
        icon-name="mdiCurrencyUsd"
        @click="openTopUpModal"
        :disabled="accountStore.isNxtGridMember"
      >
        Buy energy credit
      </nxt-button>
    </footer>
  </section>
</div>
<transactions-table :organization_id="accountStore.myProfile.organization.id" />
</template>

<script>
import { onBeforeUnmount } from 'vue';
import { useAccountStore, useRealtime } from '@nxt/libraries/api-connection';
import { useNxtModal } from '@nxt/components/NxtModal';

import { TransactionsTable } from '@nxt/components/tables';
import { TopUpModal } from '@nxt/components/modals';

export default {
  setup() {
    const accountStore = useAccountStore();
    const nxtModal = useNxtModal();

    // Refresh balance by fetching profile
    accountStore.fetchMyProfile();

    const openTopUpModal = () => {
      nxtModal.open(TopUpModal, {
        props: {
          header: `Buy energy credit for ${ accountStore.myProfile.organization.name }`,
          saveButtonText: 'Purchase',
          withFlutterwave: true,
        },
        data: {
          receiver: {
            type: 'organization',
            name: accountStore.myProfile.organization.name,
            walletId: accountStore.myProfile.primary_wallet.id,
            email: accountStore.myProfile.organization.email,
            phone: accountStore.myProfile.organization.phone,
          },
        },
      });
    };

    const channelUnsubscribe = useRealtime().addChannel(sbClient => {
      const channel = sbClient.channel('ayrton_my_organization');
      channel.on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'wallets',
        filter: `id=eq.${ accountStore.myProfile.primary_wallet.id }`,
      }, accountStore.fetchMyProfile);
      return channel;
    });

    onBeforeUnmount(channelUnsubscribe);

    return {
      accountStore,
      openTopUpModal,
    };
  },

  components: { TransactionsTable },
};
</script>
