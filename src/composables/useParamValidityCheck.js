import { useRoute, useRouter } from 'vue-router';
import { useToast } from 'vue-toastification';

export const useParamValidityCheck = () => {
  const route = useRoute();
  const router = useRouter();
  const toast = useToast();

  const _generic = ({ gridId, assetName, assetPath }) => {
    if(!gridId) {
      toast.warning(`This ${ assetName } does not belong to a grid (anymore)!`, { timeout: false });
      return;
    }
    const routeGridId = parseInt(route.params.gridId);
    if(gridId !== routeGridId) {
      toast.warning(`You entered grid ID ${ route.params.gridId } but this ${ assetName } belongs to grid with ID ${ gridId }, you've been redirected..`);
      router.replace(`/grid/${ gridId }/${ assetPath }`);
    }
  };

  const forMeter = ({ gridId }) =>
    _generic({ gridId, assetName: 'meter', assetPath: `meter/${ route.params.meterId }` });

  const forGateway = ({ gridId }) =>
    _generic({ gridId, assetName: 'Gateway', assetPath: `gateway/${ route.params.meterId }` });

  const forMppt = ({ gridId }) =>
    _generic({ gridId, assetName: 'MPPT', assetPath: `mppt/${ route.params.mpptId }` });

  const forRouter = ({ gridId }) =>
    _generic({ gridId, assetName: 'router', assetPath: `router/${ route.params.routerId }` });

  return { forMeter, forGateway, forMppt, forRouter };
};
