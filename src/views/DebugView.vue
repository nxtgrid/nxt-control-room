<template>
<header>
  <h1 class="h1-thin mb-1">
    Debug
  </h1>
</header>

<section v-if="!isSoftwareTeam" class="card">
  <p class="p mb-0-half">Ah ah ah! You didn't say the magic word!</p>
  <img src="@/assets/img/ahahah-no-magic-word.jpeg"/>
</section>

<template v-else>
  <section class="card">
    <header class="card-header">
      <h2 class="h2">
        Rest Endpoints
      </h2>
    </header>

    <p class="p mb-0-half">
      Do a reconciliation round for all suspended meter-interactions for all grids.
    </p>
    <nxt-button
      size="tiny"
      @click="reconcileAllSuspendedMeterInteractions"
    >Reconcile suspended meter interactions</nxt-button>

    <hr class="my-2">

    <p class="p mb-0-half">
      Reconcile meter interaction batch executions like FS control or meter scans. Stale = older than 12 hours.
    </p>
    <nxt-button
      size="tiny"
      @click="reconcileStaleBatches"
    >Reconcile stale batch executions</nxt-button>
  </section>

  <section class="card mt-1">
    <header class="card-header">
      <h2 class="h2">
        Send any API request
      </h2>
    </header>
    <form @submit.prevent="makeAnyRequest">
      <div class="nxt-form-column">
        <label for="endpoint">Endpoint</label>
        <input
          id="endpoint"
          type="text"
          class="nxt-input"
          v-model="anyRequestData.endpoint"
        />
      </div>
      <div class="nxt-form-column mt-1">
        <label for="method">
          Method
        </label>
        <nxt-select
          id="method"
          v-model="anyRequestData.method"
          :options="[ 'post', 'get' ]"
          placeholder="Select method"
        />
      </div>
      <div class="nxt-form-column mt-1">
        <label for="payload">
          Payload (type valid JSON!)
        </label>
        <input
          id="payload"
          type="text"
          class="nxt-input"
          v-model="anyRequestData.payload"
        />
      </div>
      <nxt-button
        class="mt-1"
        type="submit"
        variant="primary"
        size="small"
      >
        Submit
      </nxt-button>
    </form>
  </section>
</template>
  <!-- <button
    v-if="accountStore.myProfile?.member?.id === 41"
    @click="bobsTestFn"
    style="cursor: pointer;"
  >Bob's test button 🫢</button> -->
</template>

<script>
// import { supabaseRepo } from '@/repo/supabaseRepo';
import { restRepo } from '@/repo/restRepo';
import { useAccountStore } from '@nxt/libraries/api-connection';
import { computed, reactive } from 'vue';

import { NxtSelect } from '@nxt/components/form';

export default {
  setup() {
    const accountStore = useAccountStore();
    const isSoftwareTeam = computed(() => {
      return accountStore.myProfile?.member?.id === 41;
    });

    const reconcileAllSuspendedMeterInteractions = () => {
      restRepo.fetcher
        .post('meter-interactions/reconcile-suspended')
        .json()
        .catch(restRepo.unwrapError)
        .then(console.info)
        .catch(console.error)
      ;
    };

    const reconcileStaleBatches = () => {
      restRepo.fetcher
        .post('directive-batch-executions/reconcile-stale')
        .json()
        .catch(restRepo.unwrapError)
        .then(console.info)
        .catch(console.error)
      ;
    };

    /**
     * Any API request
     */

    const anyRequestData = reactive({
      endpoint: '',
      method: 'post',
      payload: '',
    });

    // { "meter_id": 1765, "meter_interaction_type": "READ_DATE" }
    // { "meter_id": 1765, "meter_interaction_type": "SET_DATE", "payload_data": { "year": 2026, "month": 3, "day": 18 } }

    const makeAnyRequest = () => {
      restRepo
        .fetcher(anyRequestData.endpoint, {
          method: anyRequestData.method,
          ...(anyRequestData.payload?.length && { json: JSON.parse(anyRequestData.payload) }),
        })
        .json()
        .catch(restRepo.unwrapError)
        .then(console.info)
        .catch(console.error)
      ;
    };

    return { isSoftwareTeam, reconcileAllSuspendedMeterInteractions, reconcileStaleBatches, anyRequestData, makeAnyRequest, accountStore };
  },

  components: { NxtSelect },
};
</script>
