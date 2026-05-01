import { stringify } from 'qs';
import download from 'downloadjs';
import { baseOpsRestRepo } from '@nxt/libraries/api-connection';

export const restRepo = {
  ...baseOpsRestRepo,

  retryCommissioning(id) {
    return this.fetcher
      .post('meter-installs/retry-commissioning', { json: { id } })
      .json()
      .catch(this.unwrapError)
    ;
  },

  syncMpptsForGrid(id) {
    return this.fetcher
      .get(`mppts/sync/${ id }`)
      .json()
      .catch(this.unwrapError)
    ;
  },

  syncEpicollectOneSurvey(json) {
    return this.fetcher
      .post('epicollect/sync-one-survey', { json })
      .json()
      .catch(this.unwrapError)
    ;
  },

  syncEpicollectOneOrganization(json) {
    return this.fetcher
      .post('epicollect/sync-one-organization', { json })
      .json()
      .catch(this.unwrapError)
    ;
  },

  // resetDemo() {
  //   return this.fetcher
  //     .get('demo/reset')
  //     .json()
  //     .catch(this.unwrapError)
  //   ;
  // },

  generatePayout(json) {
    return this.fetcher
      .post('payouts', { json })
      .json()
      .catch(this.unwrapError)
    ;
  },

  download(gridId, entity, params) {
    return this.fetcher
      .get(`grids/${ gridId }/${ entity }/download`, {
        searchParams: params ? stringify(params) : undefined,
      })
      .then(res => res.blob())
      .then(blob => download(blob, `${ entity }.csv`, 'text/csv'))
      .catch(this.unwrapError)
    ;
  },

  getFeaturePresentations() {
    // If we need this again, we can recreate in supabaseRepo, imitating this:
    // async findFeaturesByAccountId(account_id: number) {
    //   const memberWithFeatures = await this.memberRepository.findOne({
    //     where: {
    //       account: { id: account_id },
    //       features: { is_deleted: false },
    //     },
    //     relations: { account: true, features: true },
    //   });

    //   return memberWithFeatures?.features.map(({ uuid }) => uuid) ?? [];
    // }
    // return this.fetcher
    //   .get('members/features-seen')
    //   .json()
    //   .catch(this.unwrapError)
    // ;
  },

  saveFeaturePresentationProgress(/* features */) {
    // If we need this again, we can recreate in supabaseRepo, imitating this:
    // async createFeaturesSeen(account_id: number, features: string[]) {
    //   const member = await this.memberRepository.findOne({
    //     where: { account: { id: account_id } },
    //     relations: { account: true },
    //   });

    //   // @TODO :: Batch this to avoid lots of reads/writes and possible collisions
    //   const promises = features.map(async uuid => {
    //     // Create or get feature
    //     let featureToStore;
    //     const existingFeature = await this.dataSource.getRepository(Feature)
    //       .findOne({ where: { uuid } });
    //     if (existingFeature) {
    //       featureToStore = existingFeature;
    //     }
    //     else {
    //       const newFeature = new Feature();
    //       newFeature.uuid = uuid;
    //       await this.dataSource.manager.save(newFeature);
    //       featureToStore = newFeature;
    //     }
    //     // Create or get relation to member
    //     let relation;
    //     const existingRelation = await this.dataSource.getRepository(MemberFeature)
    //       .findOne({ where: { member_id: member.id, feature_id: featureToStore.id } });
    //     if (existingRelation) {
    //       relation = existingRelation;
    //     }
    //     else {
    //       const newRelation = new MemberFeature();
    //       newRelation.member_id = member.id;
    //       newRelation.feature_id = featureToStore.id;
    //       await this.dataSource.manager.save(newRelation);
    //       relation = newRelation;
    //     }
    //     return relation;
    //   });

    //   await Promise.all(promises);
    //   return { success: true };
    // }
    // return this.fetcher
    //   .post('members/features-seen', { json: features })
    //   .json()
    //   .catch(this.unwrapError)
    // ;
  },

  importTestMeters(formData) {
    return this.fetcher
      .post('meters/testing/import', {
        body: formData,
        // Override JSON type to default
        headers: { 'Content-Type': undefined },
      })
      .json()
      .catch(this.unwrapError)
    ;
  },

  generateOfflineClearTamperTokens(formData) {
    return this.fetcher
      .post('meters/offline-clear-tamper-tokens', {
        body: formData,
        // Override JSON type to default
        headers: { 'Content-Type': undefined },
      })
      .then(res => res.blob())
      .then(blob => download(blob, 'clear-tamper-tokens.csv', 'text/csv'))
      .catch(this.unwrapError)
    ;
  },

  generateTokenFor(externalReference, tokenData) {
    return this.fetcher
      .post(`meters/${ externalReference }/tokens/generate`, {
        json: tokenData,
      })
      .json()
      .catch(this.unwrapError)
    ;
  },

  deliverTokenTo(externalReference, token) {
    return this.fetcher
      .post(`meters/${ externalReference }/tokens/deliver`, {
        json: { token },
      })
      .json()
      .catch(this.unwrapError)
    ;
  },

  createPdFlow(json) {
    return this.fetcher
      .post('pd-flows', { json, timeout: false })
      .json()
      .catch(this.unwrapError)
    ;
  },
};
