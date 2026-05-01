<template>
<header>
  <h1 class="h1-thin mb-1">
    Tools
  </h1>
</header>
<div class="grid-3">
  <article
    v-for="tool in tools"
    :key="tool.title"
    class="card"
  >
    <header class="card-header">
      <h2 class="h2">
        {{ tool.title }}
      </h2>
    </header>
    <p class="p">
      {{ tool.description }}
    </p>
    <footer class="card-footer">
      <nxt-button
        :to="tool.link"
        class="pull-right"
        size="small"
      >
        Open
      </nxt-button>
    </footer>
  </article>
</div>
</template>

<script>
export default {
  setup() {
    const tools = [
      {
        title: 'Meter testing',
        description: 'Install and test metering hardware bypassing regular procedures.',
        link: '/tools/meter-testing',
      },
      {
        title: 'Offline clear tamper tokens',
        description: 'Generate a downloadable list of clear tamper tokens for offline use.',
        link: '/tools/offline-clear-tamper-tokens',
      },
      {
        title: 'Emergency tokens',
        description: 'Generate topup tokens for emergency purposes.',
        link: '/tools/emergency-topup',
      },
      {
        title: 'Token retry',
        description: 'Retry sending a token that failed to be delivered to a meter.',
        link: '/tools/retry-token',
      },
      {
        title: 'Epicollect sync',
        description: 'Initiate a full sync or import a single survey.',
        link: '/tools/epicollect-sync',
      },
      {
        title: 'Realtime orders',
        description: '🎡 Playground feature 🤹🏽. See orders happening in real time.',
        link: '/tools/realtime-orders',
      },
      {
        title: 'Presence',
        description: '🎡 Playground feature 🤹🏽. See who\'s online on any NXT platform 😮',
        link: '/tools/presence',
      },
    ];

    return { tools };
  },
};
</script>
