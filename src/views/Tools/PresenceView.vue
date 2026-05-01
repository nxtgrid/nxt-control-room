<template>
<header><h1 class="h1-thin mb-1">Presence</h1></header>
<ul class="presence-list">
  <li
    v-for="user in onlineUsers"
    :key="user.id"
    class="presence-user"
  >
    <img
      class="presence-avatar"
      :src="user.picture ?? genericProfilePic"
      :alt="user.username + ' profile picture'"
      referrerpolicy="no-referrer"
    />
    <span class="presence-name">{{ user.username }}</span>
    <span class="text-tiny">({{ user.browsingFrom }})</span>
  </li>
</ul>
</template>

<script>
import { usePresence } from '@nxt/libraries/global-presence';
import genericProfilePic from '@nxt/components/dashboard/generic-profile.png';
import { onUnmounted } from 'vue';

export default {
  setup() {
    const { subscribeToState, unsubscribeFromState, onlineUsers } = usePresence();
    subscribeToState();

    onUnmounted(unsubscribeFromState);

    return { onlineUsers, genericProfilePic };
  },
};
</script>

<style lang="scss">
.presence-list {
  display: flex;
  flex-wrap: wrap;
  list-style: none;
  column-gap: 16px;
  row-gap: 1rem;
  padding: 0;
}

.presence-user {
  width: 140px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.presence-avatar {
  width: 100px;
  height: 100px;
  border-radius: 50px;
  object-fit: cover;
  text-align: center;
  background-color: $nxt-color-background-light;
}

.presence-name {
  font-weight: 700;
  margin-block: 0.125rem;
  text-align: center;
}
</style>
