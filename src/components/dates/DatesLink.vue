<template>
  <router-link to="/citas" class="dates-link">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
    Mis citas
  </router-link>
</template>

<style scoped>
.dates-link {
  display: inline-flex;
  justify-self: end;
  align-items: center;
  gap: 7px;
  padding: 8px 12px;
  min-height: 44px;
  border: 1px solid var(--rm-border);
  border-radius: 999px;
  color: var(--rm-text);
  text-decoration: none;
  white-space: nowrap;
  font-size: 13px;
  font-weight: var(--rm-weight-strong);
}
.dates-link:hover { border-color: var(--rm-accent); color: var(--rm-accent-dark); }
</style>
