<template>
<a
  v-if="link"
  :href="link"
  target="_blank"
  class="cell-external-link"
>
  <mdi-icon name="mdiOpenInNew" />
</a>
</template>

<script>
const { VITE_JIRA_URL } = import.meta.env;

export default {
  props: {
    data: {
      type: Object,
      required: true,
    },
    field: {
      type: String,
      required: true,
    },
    settings: {
      type: Object,
      required: true,
    },
  },
  computed: {
    link() {
      const { linkType } = this.settings;
      if(linkType === 'JIRA') {
        const { external_reference } = this.data;
        return external_reference ? (VITE_JIRA_URL + external_reference) : null;
      }
      if(linkType === 'PAYOUT') {
        return this.data.draft_link;
      }
      return null;
    },
  },
};
</script>

<style lang="scss">
.cell-external-link {
  display: flex;
  color: $nxt-color-blue-highlight;
}
</style>
