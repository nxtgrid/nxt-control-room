import { createRouter, createWebHistory } from 'vue-router';
import { stringify, parse } from 'qs';

const routes = [

  /**
   * Top-level Routes
  **/

  {
    path: '/grids',
    alias: '/',
    name: 'grids',
    meta: { pageTitle: 'Grids' },
    component: () => import('@/views/GridsView.vue'),
  },

  {
    path: '/organizations',
    name: 'organizations',
    meta: { pageTitle: 'Developers' },
    component: () => import('@/views/OrganizationsView.vue'),
  },

  {
    path: '/global-performance',
    name: 'global-performance',
    meta: { pageTitle: 'Performance' },
    component: () => import('@/views/GlobalPerformanceView.vue'),
  },

  {
    path: '/tools',
    name: 'tools',
    meta: { noCrumbs: true, pageTitle: 'Tools' },
    component: () => import('@/views/ToolsView.vue'),
  },

  {
    path: '/my-organization',
    name: 'my-organization',
    meta: { pageTitle: 'My organization' },
    component: () => import('@/views/MyOrganizationView.vue'),
  },

  {
    path: '/search',
    name: 'search',
    meta: { pageTitle: 'Search' },
    component: () => import('@nxt/components/dashboard/global-search/GlobalSearchView.vue'),
  },


  /**
   * Grid Routes
  **/

  {
    path: '/grid/:gridId/dashboard',
    alias: '/grid/:gridId',
    name: 'grid--dashboard',
    meta: { noCrumbs: true, pageTitle: '%s dashboard' },
    component: () => import('@/views/Grid/GridDashboardView.vue'),
  },

  {
    path: '/grid/:gridId/meters',
    name: 'grid--meters',
    meta: { pageTitle: '%s meters' },
    component: () => import('@/views/Grid/Meters/MetersView.vue'),
  },

  {
    path: '/grid/:gridId/meter/:meterId',
    name: 'grid--meter',
    meta: { pageTitle: 'Meter' },
    component: () => import('@/views/Grid/Meters/MeterView.vue'),
  },

  {
    path: '/grid/:gridId/meter/:meterId/top-ups',
    name: 'grid--meter--top-ups',
    meta: { pageTitle: 'Meter top-ups' },
    component: () => import('@/views/Grid/Meters/Topups/TopupsView.vue'),
  },

  {
    path: '/grid/:gridId/meter/:meterId/interactions',
    name: 'grid--meter--interactions',
    meta: { pageTitle: 'Meter interactions' },
    component: () => import('@/views/Grid/Meters/Interactions/MeterInteractionsView.vue'),
  },

  {
    path: '/grid/:gridId/meter/:meterId/issues',
    name: 'grid--meter--issues',
    meta: { pageTitle: 'Meter issues' },
    component: () => import('@/views/Grid/Meters/Issues/IssuesView.vue'),
  },

  {
    path: '/grid/:gridId/issues',
    name: 'grid--issues',
    meta: { pageTitle: '%s issues' },
    component: () => import('@/views/Grid/Issues/IssuesView.vue'),
  },

  {
    path: '/grid/:gridId/financials',
    name: 'grid--financials',
    meta: { pageTitle: '%s financials' },
    component: () => import('@/views/Grid/Financials/FinancialsView.vue'),
  },

  {
    path: '/grid/:gridId/financials/connection-fees',
    name: 'grid--financials--connection-fees',
    meta: { pageTitle: '%s connection fees' },
    component: () => import('@/views/Grid/Financials/ConnectionFees/ConnectionFeesView.vue'),
  },

  {
    path: '/grid/:gridId/financials/payouts',
    name: 'grid--financials--payouts',
    meta: { pageTitle: '%s payouts' },
    component: () => import('@/views/Grid/Financials/Payouts/PayoutsView.vue'),
  },

  {
    path: '/grid/:gridId/financials/payouts/:payoutId',
    name: 'grid--financials--payout--details',
    meta: { pageTitle: '%s payout details' },
    component: () => import('@/views/Grid/Financials/Payouts/PayoutView.vue'),
  },

  {
    path: '/grid/:gridId/customers',
    name: 'grid--customers',
    meta: { pageTitle: '%s customers' },
    component: () => import('@/views/Grid/Customers/CustomersView.vue'),
  },

  {
    path: '/grid/:gridId/customer/:customerId',
    name: 'grid--customer',
    meta: { pageTitle: 'Customer' },
    component: () => import('@/views/Grid/Customers/CustomerView.vue'),
  },

  {
    path: '/grid/:gridId/customer/:customerId/connection/:connectionId',
    name: 'grid--customer--connection',
    meta: { pageTitle: 'Connection' },
    component: () => import('@/views/Grid/Customers/Connection/ConnectionView.vue'),
  },

  {
    path: '/grid/:gridId/walkaround',
    name: 'grid--walkaround',
    meta: { noCrumbs: true, pageTitle: '%s walkaround' },
    component: () => import('@/views/Grid/Walkaround/WalkaroundView.vue'),
  },

  {
    path: '/grid/:gridId/agents',
    name: 'grid--agents',
    meta: { pageTitle: '%s agents' },
    component: () => import('@/views/Grid/Agents/AgentsView.vue'),
  },

  {
    path: '/grid/:gridId/agent/:agentId',
    name: 'grid--agent',
    meta: { pageTitle: 'Agent' },
    component: () => import('@/views/Grid/Agents/AgentView.vue'),
  },

  {
    path: '/grid/:gridId/full-service-control',
    name: 'grid--full-service-control',
    meta: { pageTitle: '%s full service control' },
    component: () => import('@/views/Grid/FsControl/FsControlView.vue'),
  },

  {
    path: '/grid/:gridId/full-service-control/batch-execution/:batchExecutionId',
    name: 'grid--batch-execution',
    meta: { pageTitle: '%s full service control' },
    component: () => import('@/views/Grid/FsControl/BatchExecutionView.vue'),
  },

  {
    path: '/grid/:gridId/top-ups',
    name: 'grid--top-ups',
    meta: { pageTitle: '%s top-ups' },
    component: () => import('@/views/Grid/Topups/TopupsView.vue'),
  },

  {
    path: '/grid/:gridId/hardware',
    name: 'grid--hardware',
    meta: { pageTitle: '%s hardware' },
    component: () => import('@/views/Grid/Hardware/HardwareView.vue'),
  },

  {
    path:'/grid/:gridId/devices',
    name: 'grid--devices',
    meta: { pageTitle: '%s devices' },
    component: () => import('@/views/Grid/Devices/DevicesView.vue'),
  },

  {
    path:'/grid/:gridId/device/:deviceId',
    name: 'grid--device',
    meta: { pageTitle: 'Device' },
    component: () => import('@/views/Grid/Devices/DeviceView.vue'),
  },

  {
    path: '/grid/:gridId/scans',
    name: 'grid--scans',
    meta: { pageTitle: '%s meter scans' },
    component: () => import('@/views/Grid/Scans/ScansView.vue'),
  },

  {
    path: '/grid/:gridId/scan/:scanId',
    name: 'grid--scan',
    meta: { pageTitle: '%s meter scan' },
    component: () => import('@/views/Grid/Scans/ScanView.vue'),
  },

  {
    path: '/grid/:gridId/meter-interaction-queue',
    name: 'grid--meter-interaction--queue',
    meta: { pageTitle: '%s meter interaction queue' },
    component: () => import('@/views/Grid/MeterInteractionQueue/MeterInteractionQueueView.vue'),
  },

  {
    path: '/grid/:gridId/gateway/:gatewayId',
    name: 'grid--gateway',
    meta: { pageTitle: '%s Gateway' },
    component: () => import('@/views/Grid/Gateways/GatewayView.vue'),
  },

  {
    path: '/grid/:gridId/router/:routerId',
    name: 'grid--router',
    meta: { pageTitle: '%s router' },
    component: () => import('@/views/Grid/Routers/RouterView.vue'),
  },

  {
    path: '/grid/:gridId/mppt/:mpptId',
    name: 'grid--mppt',
    meta: { pageTitle: '%s MPPT' },
    component: () => import('@/views/Grid/Mppts/MpptView.vue'),
  },

  {
    path: '/grid/:gridId/mppts',
    name: 'grid--mppts',
    meta: { pageTitle: '%s MPPTs' },
    component: () => import('@/views/Grid/Mppts/MpptsView.vue'),
  },

  {
    path: '/grid/:gridId/audits',
    name: 'grid--audits',
    meta: { pageTitle: '%s audits' },
    component: () => import('@/views/Grid/Audits/AuditsView.vue'),
  },

  {
    path: '/grid/:gridId/info',
    name: 'grid--info',
    meta: { pageTitle: '%s details' },
    component: () => import('@/views/Grid/Info/InfoView.vue'),
  },


  /**
   * Organization Routes
  **/

  {
    path: '/organization/:organizationId/dashboard',
    alias: '/organization/:organizationId',
    name: 'organization--dashboard',
    meta: { pageTitle: '%s dashboard' },
    component: () => import('@/views/Organization/OrganizationDashboardView.vue'),
  },

  {
    path: '/organization/:organizationId/transactions',
    name: 'organization--transactions',
    meta: { pageTitle: '%s transactions' },
    component: () => import('@/views/Organization/Transactions/TransactionsView.vue'),
  },


  /**
   * Tooling Routes
  **/

  {
    path: '/tools/meter-testing',
    name: 'tools--meter-testing',
    meta: { pageTitle: 'Meter testing' },
    component: () => import('@/views/Tools/MeterTestingView.vue'),
  },

  {
    path: '/tools/meter-testing/:meterId',
    name: 'tools--meter-testing--meter',
    meta: { pageTitle: 'Meter test' },
    component: () => import('@/views/Tools/MeterTest/MeterTestView.vue'),
  },

  {
    path: '/tools/offline-clear-tamper-tokens',
    name: 'tools--offline-clear-tamper-tokens',
    meta: { pageTitle: 'Offline clear tamper tokens' },
    component: () => import('@/views/Tools/OfflineClearTamperTokensView.vue'),
  },

  {
    path: '/tools/emergency-topup',
    name: 'tools-emergency-topup',
    meta: { pageTitle: 'Emergency top-up' },
    component: () => import('@/views/Tools/EmergencyTopupView.vue'),
  },

  {
    path: '/tools/retry-token',
    name: 'tools-retry-token',
    meta: { pageTitle: 'Token retry' },
    component: () => import('@/views/Tools/RetryTokenView.vue'),
  },

  {
    path: '/tools/epicollect-sync',
    name: 'tools-epicollect-sync',
    meta: { pageTitle: 'Epicollect sync' },
    component: () => import('@/views/Tools/EpicollectSyncView.vue'),
  },

  {
    path: '/tools/realtime-orders',
    name: 'tools-realtime-orders',
    meta: { pageTitle: 'Realtime orders' },
    component: () => import('@/views/Tools/RealtimeOrdersView.vue'),
  },

  {
    path: '/tools/presence',
    name: 'tools-presence',
    meta: { pageTitle: 'Presence' },
    component: () => import('@/views/Tools/PresenceView.vue'),
  },

  {
    path: '/debug',
    name: 'debug',
    meter: { pageTitle: 'Debug' },
    component: () => import('@/views/DebugView.vue'),
  },

  /**
   * Account routes
  **/

  {
    path: '/account/my-profile',
    name: 'account--my-profile',
    meta: { pageTitle: 'My profile' },
    component: () => import('@nxt/components/dashboard/views/MyProfileView.vue'),
  },


  /**
   * PD Routes
  **/

  {
    path: '/pd-pipeline',
    name: 'pd-pipeline',
    meta: { pageTitle: 'Project pipelines' },
    component: () => import('@/views/pd/PdPipelineView.vue'),
  },

  {
    path: '/pd/site/:siteId',
    name: 'pd--site',
    meta: { pageTitle: 'Project' },
    component: () => import('@/views/pd/site/PdSiteView.vue'),
  },

  {
    path: '/pd/prospect/:prospectId',
    name: 'pd--prospect',
    meta: { pageTitle: 'Prospect' },
    component: () => import('@/views/pd/PdProspectView.vue'),
  },


  /**
   * Public routes
  **/

  {
    path: '/login',
    name: 'login',
    meta: { pageTitle: 'Log in' },
    component: { render: () => null },
  },

  {
    path: '/account/forgot-password',
    name: 'account--forgot-password',
    meta: { public: true, pageTitle: 'Forgot password' },
    component: () => import('@/views/Account/ForgotPasswordView.vue'),
  },

  {
    path: '/account/verify',
    name: 'account--verify',
    meta: { public: true, isReset: false, pageTitle: 'Set password' },
    component: () => import('@/views/Account/SetPasswordView.vue'),
  },

  {
    path: '/account/reset-password',
    name: 'account--reset-password',
    meta: { public: true, isReset: true, pageTitle: 'Reset password' },
    component: () => import('@/views/Account/SetPasswordView.vue'),
  },

  {
    path: '/:catchAll(.*)*',
    redirect: '/',
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0 }),
  parseQuery: parse,
  stringifyQuery: stringify,
  routes,
});

export default router;
