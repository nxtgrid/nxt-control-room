import { useEntityStore } from '@/stores/entity';
import { useDashboardUiStore } from '@nxt/components/dashboard';
import { inferBaseRoute } from './route-helpers';

export const setBaseBreadCrumbs = route => {
  const uiStore = useDashboardUiStore();
  const entityStore = useEntityStore();

  uiStore.setBreadCrumbs(null);

  if(route.meta.noCrumbs) return;

  const baseRoute = inferBaseRoute(route);
  let baseCrumbs = null;

  if(baseRoute === 'grid') {
    baseCrumbs = [ {
      path: `/grid/${ route.params.gridId }`,
      label: entityStore.gridMeta.name,
    } ];
  }
  else if(baseRoute === 'organization') {
    baseCrumbs = [ {
      path: `/organization/${ route.params.organizationId }`,
      label: entityStore.organizationMeta.name,
    } ];
  }
  else if (baseRoute === 'tools') {
    baseCrumbs = [
      {
        path: '/tools/',
        label: 'Tools',
      },
    ];
  }
  else if (baseRoute === 'pd') {
    baseCrumbs = [
      {
        path: '/pd-pipeline/',
        label: 'Projects',
      },
    ];
  }

  uiStore.setBreadCrumbs(baseCrumbs);
};
