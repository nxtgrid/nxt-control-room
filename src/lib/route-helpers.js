import { equals } from 'ramda';

export const inferBaseRoute = route => route.path.split('/').filter(Boolean)[0];

export const hasBaseRouteChanged = (to, from) => {
  // First route or route directly after logging in / setting password
  if(!from.name || [ 'login', 'account--reset-password', 'account--verify' ].includes(from.name)) return true;
  if(to.params.gridId !== from.params.gridId) return true;
  if(to.params.organizationId !== from.params.organizationId) return true;
  return false;
};

export const hasPageChanged = (to, from) => to.name !== from.name;

export const haveParamsChange = (to, from) => !equals(from.params, to.params);
