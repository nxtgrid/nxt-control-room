<template>
<nxt-logo class="header-logo" />
<div class="dashboard-header__actions">
  <realtime-status />
  <app-switcher v-if="[ 41, 47, 122 ].includes(accountStore.myProfile?.member?.id)"/>
  <global-search-box style="margin-left: 8px;" />
</div>
</template>

<script>
import { useAccountStore, RealtimeStatus } from '@nxt/libraries/api-connection';
import { NxtLogo, AppSwitcher } from '@nxt/components';
import { GlobalSearchBox } from '@nxt/components/dashboard/global-search';

export default {
  setup() {
    const accountStore = useAccountStore();
    return { accountStore };
  },

  components: { NxtLogo, RealtimeStatus, AppSwitcher, GlobalSearchBox },
};
</script>
