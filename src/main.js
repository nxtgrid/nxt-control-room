import { createApp } from 'vue';
import { createPinia } from 'pinia';
import VueRewards from 'vue-rewards';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';

import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import relativeTime from 'dayjs/plugin/relativeTime';

import AppLoader from '@/components/AppShell/AppLoader.vue';
import BetaFlag from '@/components/BetaFlag/BetaFlag.vue';

import router from './router';
import { nxtVue } from '@nxt/nxt-vue';
import { nxtTracking } from '@nxt/libraries/plugins/nxt-tracking';
import { applyRouteGuards } from '@/lib/route-guards';
import mdiIcons from '@/lib/icon-list';
import { componentMap as tableCellMap } from '@/components/Table/Cell/CellComponentMap';

import 'normalize.css';
import '@/assets/scss/index.scss';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);

const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);

createApp(AppLoader)
  .use(pinia)
  .use(router)
  .use(VueRewards)
  .use(nxtVue, { mdiIcons, tableCellMap })
  .use(nxtTracking)
  .component('BetaFlag', BetaFlag)
  .mount('#app')
;

applyRouteGuards(router);
