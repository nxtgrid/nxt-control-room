<template>
<div
  class="pd-action"
  :class="computedStatus && `pd-action--${ computedStatus.status }`"
>
  <div class="pd-action__content">
    <div class="pd-action__text">
      <p class="h5">{{ action.name }}</p>
      <p class="p mb-1">{{ action.type }}</p>
    </div>
    <div class="pd-action__action">
      <div class="pd-action__files">
        <a
          v-if="action.latest_document"
          :href="GOOGLE_DOCS_URL + '/' + action.latest_document.google_drive_document_id"
          target="_blank"
          class="pd-action__file"
        >
          <mdi-icon :scale="32" name="mdiFileDocumentOutline" />
          <span>{{ action.latest_document.title }}</span>
        </a>
        <div v-else-if="action.type === 'UPLOAD'">
          <input
            type="file"
          >
        </div>
      </div>
    </div>
  </div>
  <div class="pd-action__status">
    <mdi-icon
      v-if="computedStatus"
      :name="computedStatus.icon"
    />
  </div>
</div>
</template>

<script>
import { computed } from 'vue';
import { GOOGLE_DOCS_URL } from '@/lib/constants';

export default {
  props: {
    action: {
      type: Object,
      required: true,
    },
  },

  setup(props) {
    const computedStatus = computed(() => {
      if(props.action.status === 'SUCCESSFUL') return {
        status: 'completed',
        icon: 'mdiCheckBold',
      };
      if(props.action./* completeToUnlock.length */status === 'PENDING') return {
        status: 'locked',
        icon: 'mdiLockOutline',
      };
      return null;
    });

    return { computedStatus, GOOGLE_DOCS_URL };
  },
};
</script>

<style lang="scss">
$shadow-inset:
  inset 2px 2px 5px #c2c2c2,
  inset -3px -3px 7px #fff;

.pd-action {
  position: relative;
  padding: 1rem 16px;
  border: 2px solid $nxt-color-blue-light;
  border-radius: 8px;
  background-color: $nxt-color-background-lightest;

  &__content {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  &__action {
    margin-top: auto;
  }

  &--locked {
    cursor: not-allowed;

    .pd-action__content {
      opacity: 0.5;
      pointer-events: none;
    }
  }

  &__status {
    position: absolute;
    top: -8px;
    right: -8px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 3px solid $nxt-color-blue-light;
    background-color: $nxt-color-background-lightest;
    border-radius: 100%;
    width: 36px;
    height: 36px;
    color: $nxt-color-blue-lighter;
  }

  &__files {
    border-radius: 4px;
    box-shadow: $shadow-inset;
    padding: 0.5rem 8px;
  }

  &__file {
    display: flex;
    align-items: center;
    font-size: 0.875rem;
    text-decoration: none;
    color: inherit;

    svg {
      color: $nxt-color-blue-lighter;
    }

    @media (hover: hover) {
      &:hover {
        text-decoration: underline;
      }
    }
  }
}
</style>
