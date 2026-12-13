<template>
  <footer class="footer">
    <div class="container footer-content">
      <div class="footer-brand">
        <img
          src="/images/logo-maxtrains-96.png"
          alt=""
          class="footer-logo"
          width="28"
          height="28"
        />
        <span class="footer-title">MaxTrains</span>
      </div>

      <p class="footer-text">
        Développé avec
        <i class="ri-heart-fill footer-heart" aria-hidden="true"></i>
        <span class="sr-only">amour</span>
        par
        <a
          href="https://yanisbelkadi.fr"
          target="_blank"
          rel="noopener noreferrer"
          class="footer-link"
        >
          Yanis Belkadi
        </a>
      </p>

      <p class="footer-copyright">
        © {{ currentYear }} MaxTrains, site non officiel
        <NuxtLink to="/mentions-legales" class="footer-link footer-legal">Mentions légales</NuxtLink>
      </p>
    </div>
  </footer>
</template>

<script setup lang="ts">
  const currentYear = new Date().getFullYear()
</script>

<style lang="scss" scoped>
  @use './Footer.scss';
</style>
