<template>
<beta-flag />
<div class="nxt-table-tabs has-border--bottom mb-1">
  <button
    class="nxt-table-tabs__button"
    :class="{ 'is-active': activeTab === 'PROSPECTS' }"
    @click="activeTab = 'PROSPECTS'"
  >
    Sale prospects
  </button>
  <button
    class="nxt-table-tabs__button"
    :class="{ 'is-active': activeTab === 'PROJECTS' }"
    @click="activeTab = 'PROJECTS'"
  >
    Projects
  </button>
</div>
<nxt-table
  v-if="activeTab === 'PROJECTS'"
  title="Projects"
  :columns="columnsProjects"
  :pg-rest-options="pgRestOptionsProjects"
  :row-link-generator="createLinkProjects"
/>
<nxt-table
  v-if="activeTab === 'PROSPECTS'"
  title="Sale prospects"
  :columns="columnsProspects"
  :pg-rest-options="pgRestOptionsProspects"
  :row-link-generator="createLinkProspects"
  :initial-variables="{
    sort: 'created_at',
    order: 'desc',
  }"
>
  <template v-slot:header>
    <nxt-button
      title="Add a new prospect via site submission form"
      icon-name="mdiViewGridPlusOutline"
      icon-only
      href="https://app.nxtgrid.co/site-submission/"
      target="_blank"
    />
  </template>
</nxt-table>
</template>

<script>
import { ref } from 'vue';
import { NxtTable } from '@nxt/components';

export default {
  setup() {
    const activeTab = ref('PROSPECTS');

    const pgRestOptionsProjects = {
      from: 'pd_sites',
      select: `
        id,
        name,
        created_at
      `,
      searchPaths: [ 'name' ],
    };

    const pgRestOptionsProspects = {
      from: 'pd_site_submissions',
      select: `
        id,
        created_at,
        site_name,
        author_organization_name,
        author_email
      `,
      searchPaths: [ 'site_name', 'author_organization_name', 'author_email' ],
    };

    const createLinkProjects = ({ id }) => `/pd/site/${ id }/`;
    const createLinkProspects = ({ id }) => `/pd/prospect/${ id }/`;

    const columnsProjects = [
      {
        field: 'created_at',
        header: 'Date',
        component: 'DateTime',
      },
      {
        field: 'name',
        header: 'Community',
      },
    ];

    const columnsProspects = [
      {
        field: 'created_at',
        header: 'Date',
        component: 'DateTime',
      },
      {
        field: 'site_name',
        header: 'Community',
      },
      {
        field: 'author_organization_name',
        header: 'Organization',
      },
      {
        field: 'author_email',
        header: 'Email',
      },
    ];

    return {
      activeTab,
      pgRestOptionsProjects,
      pgRestOptionsProspects,
      createLinkProjects,
      createLinkProspects,
      columnsProjects,
      columnsProspects,
    };
  },

  components: { NxtTable },
};
</script>

<style lang="scss">
.has-border--bottom {
  border-bottom: thin solid $nxt-color-blue-light;
}
</style>
