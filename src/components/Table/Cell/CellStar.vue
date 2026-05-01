<template>
<star-button
  :is-starred="isStarred"
  @click.stop="settings.onClick(data)"
/>
</template>

<script>
import StarButton from '@/components/StarButton/StarButton.vue';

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
    isStarred() {
      return this.data[this.field];
    },
  },

  components: { StarButton },
};
</script>
