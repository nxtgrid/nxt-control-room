import { supabaseRepo } from '@/repo/supabaseRepo';
import { useEntityStore } from '@/stores/entity';
import { useAccountStore } from '@nxt/libraries/api-connection';

export const produceAudit = createAuditFn => {
  const accountStore = useAccountStore();
  const entityStore = useEntityStore();

  const auditMeta = {
    author_name: accountStore.myProfile.full_name,
    grid_name: entityStore.gridMeta?.name,
    organization_name: entityStore.organizationMeta?.name,
  };

  const baseProps = {
    author_id: accountStore.myProfile.id,
    grid_id: entityStore.gridMeta?.id,
    organization_id: entityStore.organizationMeta?.id ?? entityStore.gridMeta?.organization_id,
  };

  const { message, ...otherProps } = createAuditFn(auditMeta);

  const toCreate = {
    ...baseProps,
    ...otherProps,
    message,
  };
  console.info('Producing audit', toCreate);
  supabaseRepo.client
    .from('audits')
    .insert(toCreate)
    .then(supabaseRepo.handleResponse)
    .catch(err => {
      console.error('Failed to produce an audit', err, toCreate);
    })
  ;
};
