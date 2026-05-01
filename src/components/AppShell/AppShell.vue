<template>
<dashboard-shell profile-link-to="/account/my-profile">
  <template #header>
    <app-header />
  </template>
  <template #side-menu>
    <app-menu />
  </template>
</dashboard-shell>
</template>

<script>
import { DashboardShell } from '@nxt/components/dashboard';
import AppHeader from './AppHeader.vue';
import AppMenu from './AppMenu.vue';

export default {
  components: { DashboardShell, AppHeader, AppMenu },
};
</script>
