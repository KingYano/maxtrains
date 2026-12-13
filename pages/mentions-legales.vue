<template>
  <article class="legal">
    <header class="legal-header">
      <h1 class="legal-title">Mentions légales</h1>
      <p class="legal-intro">
        MaxTrains est un site personnel et gratuit. Il n'est ni édité ni approuvé par la SNCF.
      </p>
    </header>

    <div class="legal-grid">
      <section class="legal-card">
        <h2>Éditeur du site</h2>
        <p>
          Le site maxtrains.fr est édité à titre personnel par Yanis Belkadi, qui en est aussi le directeur de la publication.
        </p>
        <p>
          Contact :
          <a href="https://yanisbelkadi.fr" target="_blank" rel="noopener noreferrer">yanisbelkadi.fr</a>
        </p>
      </section>

      <section class="legal-card">
        <h2>Hébergeur</h2>
        <p>
          Vercel Inc.<br />
          440 N Barranca Avenue #4133<br />
          Covina, CA 91723, États-Unis
        </p>
        <p>
          <a href="https://vercel.com" target="_blank" rel="noopener noreferrer">vercel.com</a>
        </p>
      </section>

      <section class="legal-card legal-card-wide">
        <h2>Site non officiel</h2>
        <p>
          MaxTrains est un projet indépendant. Il n'a aucun lien avec SNCF Voyageurs ni avec SNCF Connect.
          TGVmax, MAX JEUNE, MAX SENIOR, TGV INOUI et SNCF Connect sont des marques de leurs propriétaires respectifs, citées ici uniquement pour décrire le service.
        </p>
        <p>
          Les réservations se font exclusivement sur SNCF Connect. Les trajets à 0 € sont réservés aux abonnés concernés.
        </p>
      </section>

      <section class="legal-card">
        <h2>Source des données</h2>
        <p>
          Les disponibilités et la liste des gares proviennent des jeux de données ouverts publiés par la SNCF sur
          <a href="https://ressources.data.sncf.com" target="_blank" rel="noopener noreferrer">ressources.data.sncf.com</a>.
        </p>
        <p>
          Elles sont affichées telles que la SNCF les publie et peuvent être incomplètes ou en retard sur la réalité.
          Seul SNCF Connect fait foi au moment de réserver.
        </p>
        <p>
          Fond de carte : © les contributeurs d'OpenStreetMap, style humanitaire (HOT), tuiles hébergées par OpenStreetMap France.
        </p>
      </section>

      <section class="legal-card">
        <h2>Données personnelles et cookies</h2>
        <p>
          MaxTrains ne demande aucun compte, n'utilise aucun cookie de suivi et aucun outil de mesure d'audience.
        </p>
        <p>
          Vos recherches récentes et le choix du thème clair ou sombre sont enregistrés uniquement dans votre navigateur.
          Vous pouvez les effacer depuis le menu « Récentes » ou en vidant les données du site.
        </p>
        <p>
          Comme tout hébergeur, Vercel peut conserver des journaux techniques de connexion, dont l'adresse IP, pour assurer la sécurité du service.
        </p>
      </section>
    </div>

    <NuxtLink to="/" class="legal-back">
      <i class="ri-arrow-left-line" aria-hidden="true"></i>
      Retour à la recherche
    </NuxtLink>
  </article>
</template>

<script setup lang="ts">
const PAGE_TITLE = 'Mentions légales - MaxTrains'
const PAGE_DESCRIPTION = 'Mentions légales de MaxTrains : éditeur, hébergeur, source des données et données personnelles.'
const PAGE_URL = 'https://maxtrains.fr/mentions-legales'

useSeoMeta({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  ogTitle: PAGE_TITLE,
  ogDescription: PAGE_DESCRIPTION,
  ogUrl: PAGE_URL,
  twitterTitle: PAGE_TITLE,
  twitterDescription: PAGE_DESCRIPTION
})

useHead({
  link: [{ rel: 'canonical', href: PAGE_URL }]
})
</script>

<style lang="scss" scoped>
.legal {
  display: grid;
  gap: 32px;
  padding-top: 48px;
}

.legal-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 4.6vw, 3.6rem);
  font-weight: 800;
  letter-spacing: -0.045em;
  line-height: 1;
}

.legal-intro {
  margin: 16px 0 0;
  max-width: 60ch;
  color: var(--muted);
  font-size: 1.1rem;
}

.legal-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.legal-card {
  padding: 26px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r);

  h2 {
    margin: 0 0 12px;
    font-family: var(--font-display);
    font-size: 1.3rem;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  p {
    margin: 0;
    max-width: 68ch;
    color: var(--muted);
  }

  p + p {
    margin-top: 10px;
  }

  a {
    color: var(--accent);
    font-weight: 600;
    text-underline-offset: 3px;
  }
}

.legal-card-wide {
  grid-column: 1 / -1;
  background: var(--accent-soft);
  border-color: transparent;

  p {
    color: var(--text);
  }
}

.legal-back {
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 46px;
  padding: 0 20px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--on-accent);
  font-weight: 600;
  text-decoration: none;
  transition: filter 0.15s ease, transform 0.15s ease;

  &:hover {
    filter: brightness(1.08);
  }

  &:active {
    transform: translateY(1px);
  }
}

@media (max-width: 760px) {
  .legal {
    padding-top: 32px;
  }

  .legal-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
