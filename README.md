# MaxTrains

Trouver les trains à 0 € disponibles avec un abonnement MAX JEUNE ou MAX SENIOR (TGVmax), depuis sa gare, sur une liste et sur une carte.

**Site : [maxtrains.fr](https://maxtrains.fr)**

![MaxTrains, recherche de places TGVmax disponibles](public/images/og-maxtrains.png)

## Ce que fait le site

- **Recherche par gare de départ et par date.** La destination est facultative : sans destination, le site liste toutes les villes joignables à 0 € ce jour-là.
- **Résultats groupés par destination**, avec les horaires, la durée du trajet, la région et un type de destination (plage, montagne, parc d'attractions, étranger).
- **Filtres** par type de destination et par région.
- **Carte** des destinations accessibles, avec les tracés depuis la gare de départ (Leaflet).
- **Lien de réservation** : chaque train renvoie vers la recherche correspondante sur SNCF Connect, où se fait la réservation.
- **Historique** des 10 dernières recherches, gardé dans le navigateur (localStorage).
- Thème clair et sombre, version mobile, navigation au clavier.

## Données utilisées

Le site n'utilise que des données ouvertes publiées par la SNCF sur [ressources.data.sncf.com](https://ressources.data.sncf.com). Aucune clé d'API n'est nécessaire.

| Jeu de données | Producteur | Utilisation |
| --- | --- | --- |
| [Disponibilité à 30 jours de places MAX JEUNE et MAX SENIOR ouvertes à la réservation](https://ressources.data.sncf.com/explore/dataset/tgvmax/) (`tgvmax`) | SNCF Voyageurs | Trains disponibles et liste des gares de l'autocomplétion |
| [Gares de voyageurs](https://ressources.data.sncf.com/explore/dataset/gares-de-voyageurs/) (`gares-de-voyageurs`) | SNCF Gares & Connexions | Coordonnées des gares absentes du fichier local, pour la carte |

Les deux jeux sont publiés sous [licence ODbL](https://data.sncf.com/pages/licence) (Open Database License).

La SNCF met à jour le jeu `tgvmax` chaque jour en début de matinée. Le site affiche les données telles qu'elles sont publiées. Elles peuvent donc être en retard sur la réalité : seul SNCF Connect fait foi au moment de réserver.

Les coordonnées de la plupart des gares, leur région et leur type de destination sont rangés dans `utils/station-coordinates.ts` et `utils/station-categories.ts`.

## Site non officiel

MaxTrains est un projet personnel, gratuit et indépendant. Il n'a aucun lien avec SNCF Voyageurs ni avec SNCF Connect. TGVmax, MAX JEUNE, MAX SENIOR, TGV INOUI et SNCF Connect sont des marques de leurs propriétaires respectifs, citées uniquement pour décrire le service.

## Stack technique

- [Nuxt 4](https://nuxt.com) (Vue 3, TypeScript), avec rendu serveur et pages pré-générées pour le référencement
- [Pinia](https://pinia.vuejs.org) pour l'état de la recherche et l'historique
- [Leaflet](https://leafletjs.com) pour la carte
- SCSS et variables CSS pour le thème
- [Remix Icon](https://remixicon.com) pour les icônes
- Hébergement sur Vercel

## Lancer le projet en local

Il faut Node.js 20.19 ou plus, ou 22.12 ou plus (Vite 7 l'exige).

```bash
npm install
npm run dev        # http://localhost:3000
```

Autres commandes :

```bash
npm run build      # compilation pour la production
npm run preview    # aperçu de la version compilée
```

## Structure

```
maxtrains/
├── pages/
│   ├── index.vue                  # Recherche, résultats, filtres et carte
│   └── mentions-legales.vue
├── layouts/default.vue            # En-tête, pied de page, thème
├── components/
│   ├── StationAutocomplete/       # Champ gare avec autocomplétion
│   ├── FilterChips/               # Filtres par type et par région
│   ├── MultiSelect/
│   ├── MapView/                   # Carte Leaflet des destinations
│   ├── SearchHistory/             # Dernières recherches
│   ├── DarkModeToggle/
│   ├── Footer/
│   ├── Modal/
│   ├── SkeletonLoader/
│   └── Toast/
├── server/
│   ├── api/
│   │   ├── tgvmax/search.post.ts      # Trains disponibles (jeu tgvmax)
│   │   ├── stations/search.get.ts     # Autocomplétion des gares
│   │   └── stations/coordinates.post.ts
│   └── utils/station-reference.ts     # Coordonnées depuis « Gares de voyageurs », cache 24 h
├── stores/search.ts               # Store Pinia
├── composables/                   # Thème sombre, notifications
├── utils/                         # Coordonnées, régions et types des gares
├── types/
├── public/                        # Favicon, images, robots.txt, sitemap.xml
└── nuxt.config.ts
```
