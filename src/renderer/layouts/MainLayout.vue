<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <div class="main-layout">
    <RouterView />
  </div>
</template>

<style lang="scss" scoped>
.main-layout {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}
</style>
