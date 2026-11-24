# ESSTBooking — Réservation d'espaces universitaires

**Une interface web pour faciliter les demandes de réservation de salles à l'ESST.**

ESSTBooking explore une solution pratique pour organiser les réservations de salles destinées aux tutorats, soutenances et autres activités universitaires. Le projet met l'accent sur une interface claire et un parcours de réservation simple.

## Objectif

Centraliser les demandes de salles dans une expérience web accessible, plutôt que de multiplier les échanges informels.

## Stack technique

- **Frontend :** React 19, JavaScript, Vite 8
- **UI :** Tailwind CSS 4, Lucide React, Motion
- **Navigation :** React Router
- **Services :** client Supabase présent dans les dépendances

## Lancer le projet

```bash
git clone https://github.com/SabrinaTao31/ESSTBooking.git
cd ESSTBooking/client
npm ci
npm run dev
```

Le projet peut nécessiter une configuration des services externes pour certaines fonctionnalités.

## Structure

```text
ESSTBooking/
└── client/
    ├── src/          # Interface et logique applicative
    ├── public/       # Ressources statiques
    └── package.json  # Scripts et dépendances
```

## Vérifications locales

```bash
cd client
npm run lint
npm run build
```

> Projet étudiant en évolution. Ce dépôt présente le code ; il ne constitue pas une garantie de mise en production ou de disponibilité du service.

---

**Conçu et développé par [Sabrina Taouchichet](https://github.com/SabrinaTao31).**
