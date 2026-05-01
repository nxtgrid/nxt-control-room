import { useToast } from 'vue-toastification';
import { useEntityStore } from '@/stores/entity';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { useAccountStore } from '@nxt/libraries/api-connection';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { hasBaseRouteChanged, hasPageChanged, haveParamsChange } from './route-helpers';
import { setBaseBreadCrumbs } from './bread-crumbs';
// import { featurePresentation } from './feature-presentation';
export const applyRouteGuards = router => {
  router.beforeEach(async (to, from) => {
    if(to.meta.public ) return true;

    const accountStore = useAccountStore();
    const isFirstRoute = from.name === undefined;

    // If this is the first route, we await Supabase session, so we're
    // sure we have the latest session data. This is handled in the
    // supabaseRepo internals.
    if(isFirstRoute) await supabaseRepo.client.auth.getSession();

    if(to.name === 'login') {
      // if(accountStore.isLoggedIn) accountStore.doLogOut();
      return true;
    }

    if(!accountStore.isLoggedIn) {
      accountStore.setRedirectAfterLogin(to);
      return '/login';
    }

    if(!accountStore.myProfile) {
      // We wait for member meta to be fetched, which saves us
      // a lot of conditional logic in the consuming code
      // await Promise.all([ accountStore.fetchMyProfile(), featurePresentation.init() ]);
      await accountStore.fetchMyProfile();

      if(accountStore.myProfile.customer) {
        useToast().error('You\'re not allowed to use this application. Please use https://pay.nxtgrid.co instead.',
          { timeout: false, closeOnClick: false, draggable: false });
        accountStore.doLogOut();
        return false;
      }
      if(accountStore.myProfile.agent) {
        useToast().error('You can\'t use this application as an agent. Please use https://pay.nxtgrid.co instead.',
          { timeout: false, closeOnClick: false, draggable: false });
        accountStore.doLogOut();
        return false;
      }
      const memberType = accountStore.myProfile.member?.member_type;
      if(memberType === 'DEVELOPER') {
        useToast().error('We have moved to a new platform. Please use https://app.nxtgrid.co/ instead.',
          { timeout: false, closeOnClick: false, draggable: false });
        accountStore.doLogOut();
        return false;
      }
      if(memberType === 'TECH') {
        useToast().error('You can\'t use this application as a technician. Please use https://sphinx.nxtgrid.co/ instead.',
          { timeout: false, closeOnClick: false, draggable: false });
        accountStore.doLogOut();
        return false;
      }
    }
    // First load when still logged in
    // else if(isFirstRoute) {
    //   await featurePresentation.init();
    // }

    // We only want to update things if the route actually changed,
    // not an incidental refresh or update by query string, etc.
    if(hasBaseRouteChanged(to, from)) {
      // We wait for certain meta to be fetched, which saves us
      // a lot of conditional logic in the consuming code.
      try {
        await useEntityStore().setActiveEntityByRoute(to);
      }
      catch(err) {
        console.error('Error fetching meta based on route', err);
        if(err.message === 'Unauthorized') {
          useToast().error('You are trying to access a resource you don\'t have access to, redirecting...');
          return '/';
        }
        else {
          useAccountStore().setRedirectAfterLogin(to);
          return false;
        }
      }
    }

    if(hasPageChanged(to, from)) {
      setBaseBreadCrumbs(to);
      // featurePresentation.prepareForRoute(to);
    }
    else if(haveParamsChange(to, from)) {
      setBaseBreadCrumbs(to);
    }
  });

  router.afterEach(to => {
    const entityStore = useEntityStore();
    const entityName = entityStore.gridMeta?.name ?? entityStore.organizationMeta?.name;
    const newTitle = (to.meta.pageTitle ?? 'Dashboard').replace('%s', entityName);

    useDashboardUiStore().setPageTitle(newTitle);
  });
};
