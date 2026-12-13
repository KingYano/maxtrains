<template>
  <div>
    <header class="header container">
      <div class="header-content">
        <NuxtLink to="/" class="header-brand" aria-label="MaxTrains, retour à l'accueil">
          <img
            src="/images/logo-maxtrains-96.png"
            alt="MaxTrains logo"
            class="header-logo"
            width="36"
            height="36"
          />
          <p class="header-title">MaxTrains</p>
          <p class="header-subtitle">Disponibilités TGVmax en temps réel</p>
        </NuxtLink>
        <DarkModeToggle />
      </div>
    </header>
    <main class="container" role="main">
      <slot />
    </main>
    <Footer />
  </div>
</template>

<script setup>
const { initializeDarkMode } = useDarkMode()

useHead({
  htmlAttrs: {
    lang: 'fr'
  }
})

onMounted(() => {
  initializeDarkMode()
})
</script>

<style lang="scss" scoped>
@use './default.scss';
</style>
