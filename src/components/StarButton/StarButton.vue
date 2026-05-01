<template>
<button
  class="star-button"
>
  <mdi-icon
    class="star-button__icon"
    :class="[ isStarred ? 'star-button__icon--true' : 'star-button__icon--false' ]"
    :name="isStarred ? 'mdiStar' : 'mdiStarOutline'"
  />
</button>
</template>

<script>
export default {
  props: {
    isStarred: {
      type: Boolean,
      default: false,
    },
  },
};
</script>

<style lang="scss">
.star-button {
  position: relative;
  display: flex;
  cursor: pointer;
  border: 0;
  padding: 0;
  background: 0;

  // Pseudo element to increase clickable area
  &::after {
    @include pseudo;
    width: 100%;
    height: 100%;
    box-sizing: content-box;
    padding: 1rem 16px;
    top: -1rem;
    left: -16px;
  }

  &__icon {
    transition: 150ms ease-out;

    &--false {
      color: $nxt-color-blue;
      opacity: 0.6;
    }

    &--true {
      color: $nxt-color-warn;
    }
  }

  @media (hover: hover) {
    &:hover {
      .star-button__icon--false {
        opacity: 1;
      }
    }
  }
}
</style>
