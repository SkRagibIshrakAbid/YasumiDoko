<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <span>
      © 2024–{{ year }} · {{ t('app.footer') }}
      <a href="https://github.com/SkRagibIshrakAbid" target="_blank" rel="noopener">Sk Ragib Ishrak Abid</a>
    </span>
    <span class="kbd faint">{{ t('app.shortcuts') }}</span>
    <a class="btn" href="https://github.com/SkRagibIshrakAbid/YasumiDoko" target="_blank" rel="noopener">
      <AppIcon name="github" /> {{ t('app.source') }}
    </a>
  </footer>
</template>

<style scoped>
.footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 36px 0 28px;
  font-size: 0.85rem;
  color: var(--text-muted);
}

.footer > span > a {
  font-weight: 600;
  color: var(--text);
  text-decoration-color: var(--accent);
  text-underline-offset: 3px;
}

.footer .btn {
  text-decoration: none;
}

@media (hover: none) {
  .kbd {
    display: none;
  }
}
</style>
