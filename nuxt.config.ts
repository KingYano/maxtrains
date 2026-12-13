export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@pinia/nuxt'],
  css: [
    '@fontsource-variable/bricolage-grotesque/index.css',
    '@fontsource-variable/instrument-sans/index.css',
    'remixicon/fonts/remixicon.css',
    'leaflet/dist/leaflet.css',
    '~/assets/css/main.css'
  ],
  // Rendu : les pages publiques sont pré-générées en HTML complet à la compilation (servies par le CDN),
  // pour que Google, Bing, les robots d'IA et les aperçus de liens voient le contenu sans exécuter de JavaScript.
  // Les URL inconnues passent par le rendu serveur et renvoient une vraie erreur 404.
  ssr: true,
  routeRules: {
    '/': { prerender: true },
    '/mentions-legales': { prerender: true }
  },
  experimental: {
    // Données de page incluses dans le HTML plutôt que dans un _payload.json séparé :
    // Nuxt 4.4.2 plante au pré-rendu de "/" avec l'extraction (clé de cache "/" refusée)
    payloadExtraction: false
  },
  vite: {
    // Pré-optimise ces dépendances : sinon Vite les découvre au premier chargement en dev,
    // recharge Vue en double et affiche une erreur 500 jusqu'au rafraîchissement
    optimizeDeps: {
      include: ['leaflet', 'date-fns', 'date-fns/locale', '@vue/devtools-core', '@vue/devtools-kit']
    }
  },
  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      title: 'MaxTrains',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'robots', content: 'index, follow' },
        { name: 'theme-color', content: '#047857' },
        // Valeurs communes de partage ; chaque page définit son titre, sa description et son URL
        { property: 'og:site_name', content: 'MaxTrains' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'fr_FR' },
        { property: 'og:image', content: 'https://maxtrains.fr/images/og-maxtrains.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'MaxTrains, recherche de places TGVmax disponibles' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: 'https://maxtrains.fr/images/og-maxtrains.png' }
      ],
      link: [
        { rel: 'icon', type: 'image/png', sizes: '48x48', href: '/favicon.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }
      ],
      script: [
        // Applique le thème sombre avant l'affichage, pour éviter un flash clair sur les pages pré-générées
        {
          innerHTML: "(function(){try{var s=localStorage.getItem('maxtrains-dark-mode');var d=s?s==='true':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d){document.documentElement.classList.add('dark');document.documentElement.setAttribute('data-theme','dark')}}catch(e){}})()"
        }
      ]
    }
  },
  runtimeConfig: {
    sncfApiKey: process.env.SNCF_API_KEY,
    public: {
      sncfApiUrl: 'https://api.sncf.com/v1/',
      openDataSoftUrl: 'https://ressources.data.sncf.com/api/v2/catalog/datasets/referentiel-gares-voyageurs/records'
    }
  },
  
  // Headers de sécurité
  nitro: {
    routeRules: {
      '/**': {
        headers: {
          'X-Frame-Options': 'DENY',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://ressources.data.sncf.com https://api.sncf.com; font-src 'self' data:; base-uri 'self';",
        }
      }
    }
  }
})