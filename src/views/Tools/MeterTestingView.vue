<template>
<section class="card mb-2">
  <header class="card-header">
    <h2 class="h2">
      Bulk import meters from CSV file
    </h2>
  </header>
  <div style="display: flex; flex-direction: column;">
    <label
      class=" text-bold mb-0-half"
      for="csvfile"
    >
      Import from CSV
    </label>
    <input
      id="csvfile"
      type="file"
      :disabled="isImporting"
      @change="onFileSubmit"
      accept=".csv"
    >
  </div>
  <p class="p mt-2 mb-0-half">
    <a
      :href="meterTestingTemplateUrl"
      target="_blank"
      class="link-inline"
    >
      Here you can find an example of what the file should look like
    </a>
  </p>
</section>
<nxt-table
  title="Meters in test mode"
  :columns="columns"
  provider="raw-data"
  :pagination="false"
  :data-entries="meters"
  :row-link-generator="createLink"
  :on-edit-click="turnOffTestMode"
>
  <!-- <template #header>
    <nxt-button
      title="Download a list of meters"
      size="small"
      @click="sendBatchCommand('ON')"
    >
      Turn all ON
    </nxt-button>
    <nxt-button
      title="Download a list of meters"
      size="small"
      @click="sendBatchCommand('OFF')"
    >
      Turn all OFF
    </nxt-button>
  </template> -->
</nxt-table>
</template>

<script>
import { onBeforeUnmount, ref } from 'vue';
import { useToast } from 'vue-toastification';
import { supabaseRepo } from '@/repo/supabaseRepo';
import { useRealtime } from '@nxt/libraries/api-connection';
import { restRepo } from '@/repo/restRepo';
import { useDashboardUiStore } from '@nxt/components/dashboard';

import NxtTable from '@nxt/components/table/NxtTable.vue';

export default {
  setup() {
    const toast = useToast();
    useDashboardUiStore().addBreadCrumbs([ { label: 'Meter testing' } ]);

    const meters = ref([]);

    const fetchMeters = () => {
      supabaseRepo.client
        .from('meters')
        .select(`
          id,
          external_reference
        `)
        .eq('is_test_mode_on', true)
        .then(supabaseRepo.handleResponse)
        .then(_meters => {
          meters.value = _meters;
        });
    };
    fetchMeters();

    const columns = [
      {
        field: 'external_reference',
        header: 'Meter',
      },
      {
        hasEdit: true,
        editIcon: 'mdiCloseThick',
      },
    ];

    const createLink = ({ id }) => `/tools/meter-testing/${ id }/`;

    const isImporting = ref(false);

    const onFileSubmit = evt => {
      isImporting.value = true;
      const formdata = new FormData();
      formdata.append('file', evt.target.files[0]);
      restRepo
        .importTestMeters(formdata)
        .then(res => {
          console.info('Imported meters:', res);
          toast.success('Meters imported');
          fetchMeters();
        })
        .catch(err => {
          const title = 'Error importing meters';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
        .finally(() => {
          isImporting.value = false;
        })
      ;
    };

    const turnOffTestMode = ({ id, external_reference }) => {
      supabaseRepo.client
        .from('meters')
        .update({ is_test_mode_on: false })
        .eq('id', id)
        .then(supabaseRepo.handleResponse)
        .then(() => {
          toast.success(`Meter ${ external_reference } taken out of test mode`);
          fetchMeters();
        })
        .catch(err => {
          const title = 'Error taking meter out of test mode';
          console.error(title, err);
          toast.error(`${ title }: ${ err.message }`);
        })
      ;
    };


    /**
     * Realtime
    **/

    const channelUnsubscribe = useRealtime().addChannel(sbClient => {
      const channel = sbClient.channel('ayrton_meters_testing');

      channel.on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'meters',
        filter: 'is_test_mode_on=eq.true',
      }, lala => {
        console.info('Testing realtime', lala);
        fetchMeters();
      });

      return channel;
    });

    onBeforeUnmount(channelUnsubscribe);

    const meterTestingTemplateUrl = import.meta.env.VITE_METER_TESTING_TEMPLATE_URL;

    return { meters, columns, createLink, isImporting, onFileSubmit, /* sendBatchCommand, */ turnOffTestMode, meterTestingTemplateUrl };
  },

  components: { NxtTable },
};
</script>
