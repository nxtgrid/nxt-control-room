<template>
<header><h1 class="h1-thin mb-1">Realtime orders</h1></header>

<div v-if="orders.length" class="rt-orders">
  <div
    v-for="order in orders"
    :key="order.id"
    class="card rt-order"
  >
    <span :id="order.id" class="rt-order__reward"></span>
    <p class="h3 rt-order__amount">₦ {{ order.amount }}</p>
    <p class="p text-large">
      <span class="text-bold">Receiver:</span>
      {{ order.meta_receiver_name }} {{ order.meta_receiver_name_part_2 }}
    </p>
    <p class="p text-large">
      <span class="text-bold">Sender:</span>
      {{ order.meta_sender_name }} {{ order.meta_sender_name_part_2 }}</p>
    <p class="p text-large">
      <span class="text-bold">Status:</span>
      {{ order.order_status }}
    </p>
    <p class="p text-large">
      <span class="text-bold">Author:</span>
      {{ order.meta_author_name }}
    </p>
  </div>
</div>
<div v-else>
  <img src="@/assets/img/michael-jackson-eats-popcorn.gif" />
  <p class="text-tiny">Wait for it..</p>
</div>
</template>

<script>
import { nextTick, onBeforeUnmount, shallowRef } from 'vue';
import { useRealtime } from '@nxt/libraries/api-connection';
import { update } from 'ramda';
import { useReward } from 'vue-rewards';

export default {
  setup() {
    const orders = shallowRef([]);

    const onOrderData = data => {
      if(data.eventType === 'INSERT') {
        orders.value = [ data.new, ...orders.value ];
        const { reward: confettiReward } = useReward(data.new.id, 'confetti', { zIndex: 12 });
        const { reward: balloonsReward } = useReward(data.new.id, 'balloons', {
          zIndex: 12,
          lifetime: 200,
        });
        const { reward: emojiReward } = useReward(data.new.id, 'emoji', {
          emoji: [ '🤑', '🥳', '💰', '💶' ],
          zIndex: 12,
          spread: 50,
          elementCount: 30,
        });
        nextTick(() => {
          confettiReward();
          balloonsReward();
          emojiReward();
        });
      }
      else if(data.eventType === 'UPDATE') {
        const index = orders.value.findIndex(({ id }) => id === data.new.id);
        if(index === -1) return;
        orders.value = update(index, data.new, orders.value);
      }
    };

    const channelUnsubscribe = useRealtime().addChannel(sbClient => {
      const channel = sbClient.channel('ayrton_realtime_orders');
      channel.on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, onOrderData);
      return channel;
    });

    onBeforeUnmount(channelUnsubscribe);

    return { orders };
  },
};
</script>

<style lang="scss">
.rt-orders {
  max-width: 600px;
}
.rt-order {
  position: relative;
  margin-bottom: 1rem;

  &__reward {
    position: absolute;
    left: 50%;
    bottom: 0;
  }

  &__amount {
    color: $nxt-color-blue-highlight;
    border-bottom: thin solid $nxt-color-blue-light;
    margin-bottom: 0.5rem;
    padding-bottom: 0.5rem;
  }
}
</style>
