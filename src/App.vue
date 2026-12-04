<template>
  <div id="app">
    <RouterView v-slot="{ Component, route }">
      <SidebarLayout v-if="sidebarRoutes.has(String(route.name))">
        <component :is="Component" />
      </SidebarLayout>
      <component :is="Component" v-else />
    </RouterView>
    <VerificationToast />
  </div>
</template>

<script setup lang="ts">
import SidebarLayout from './components/layout/SidebarLayout.vue'
import VerificationToast from './components/VerificationToast.vue'

const sidebarRoutes = new Set(['Discover', 'Chats', 'Chat', 'Places', 'Dates', 'Review', 'Settings', 'ProfilePhotos', 'PublicProfile', 'ProfileEdit', 'Notifications', 'DateInvite', 'VerifyDate'])
</script>

<style>

:root {
  --rm-bg: #FFFFFF;
  --rm-text: #141214;
  --rm-text-body: #4A4246;
  --rm-text-secondary: #5E5458;
  --rm-text-muted: #6E6368;
  --rm-border: #E8DEDC;
  --rm-surface-muted: #FAF8F7;
  --rm-surface-active: #F0DFE0;
  --rm-panel-radius: 16px;
  --rm-panel-outline: inset 0 0 0 1px var(--rm-border);
  --rm-content-width: 850px;
  --rm-placeholder: #9A8E92;
  --rm-accent: #B3202E;
  --rm-accent-dark: #8E1622;
  --rm-accent-darker: #6E0F19;
  --rm-btn-secondary: #F5EEED;
  --rm-success: #2E9D6A;
  --rm-success-bg: #E8F5E9;
  --rm-weight-medium: 450;
  --rm-weight-strong: 500;
  --rm-weight-heading: 550;
  --font-heading: var(--font-body);
  --font-body: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: var(--font-body);
  background: var(--rm-bg);
  color: var(--rm-text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

h1, h2, h3, h4, b, strong, legend {
  font-weight: var(--rm-weight-strong);
}

button, input, select, textarea {
  font-family: inherit;
}

:where(a, button, input, select, textarea):focus-visible {
  outline: 2px solid var(--rm-accent);
  outline-offset: 3px;
}

a {
  color: var(--rm-accent-dark);
}
a:hover {
  color: var(--rm-accent-darker);
}

#app {
  min-height: 100vh;
}
</style>
