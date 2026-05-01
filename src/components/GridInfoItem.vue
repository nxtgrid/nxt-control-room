<template>
<dt>
  {{ item.name }}
</dt>
<dd :class="item.class">
  {{ itemDisplayValue }}
  <nxt-button
    v-if="!item.blockEdit"
    :title="`Edit ${ item.name }`"
    icon-name="mdiPencilOutline"
    size="small"
    icon-only
    @click="openEditModal(item)"
  />
</dd>
</template>

<script>
import { useNxtModal } from '@nxt/components/NxtModal';
import EditGridInfoModal from '@/components/Modals/EditGridInfoModal/EditGridInfoModal.vue';
import { computed } from 'vue';
import { path } from 'ramda';
import { isNil } from 'ramda';

export default {
  props: {
    item: {
      type: Object,
      required: true,
    },
    gridInfo: {
      type: Object,
      required: true,
    },
  },

  emits: [ 'change' ],

  setup(props, ctx) {
    const nxtModal = useNxtModal();

    const splitPath = computed(() => props.item.key.split('.'));
    const itemValue = computed(() =>
      path(splitPath.value, props.gridInfo));

    const itemDisplayValue = computed(() => {
      const displayValue = isNil(itemValue.value) ? '-' :
        props.item.editInputType === 'Number' ? itemValue.value.toLocaleString() :
          itemValue.value
      ;
      const unit = props.item.unit ? ` ${ props.item.unit }` : '';
      return displayValue + unit;
    });

    const jsonB = computed(() => {
      if(splitPath.value.length < 2) return undefined;
      return props.gridInfo[splitPath.value[0]];
    });

    const openEditModal = item => {
      nxtModal.open(EditGridInfoModal, {
        props: {
          header: `Edit ${ props.gridInfo.name }`,
        },
        data: {
          item,
          itemValue,
          gridId: props.gridInfo.id,
          jsonB,
        },
        onDone: () => { ctx.emit('change'); },
      });
    };

    return { itemValue, itemDisplayValue, openEditModal };
  },
};
</script>
