# Pozeidon Store

> Boutique e-commerce et back-office de **Pozeidon Engineering SARL** — vente d'équipement Starlink, informatique et services d'installation au Cameroun.
>
> **Production : https://pozeidon-eng.com**

## Fonctionnalités

### Storefront
- **Catalogue** par catégories : fiches détaillées (multi-photos + lightbox, vidéo YouTube/mp4, prix promo, stock réel, avis clients).
- **Recherche** multi-mots (nom, description, référence).
- **Panier** Redux Toolkit : quantités, frais de livraison par ville, persistance.
- **Checkout** : paiement à la livraison, MTN MoMo / Orange Money (instructions ou **Fapshi** en ligne avec écran d'attente), codes promo, options d'installation payantes, numéro Momo payeur.
- **Espace client** : suivi de commande par numéro + téléphone, « numéro oublié ».
- **Favoris** : liste de souhaits persistante, badge dans la navigation.
- **Alertes retour en stock** : le visiteur laisse son contact sur une fiche épuisée.
- **Assistant IA** (Gemini) : répond en français sur produits/prix/stock/livraison — lit le catalogue en direct à chaque question + synthèse vocale (TTS).
- **Newsletter** : inscription footer, campagnes depuis l'admin, désinscription.
- **SEO** : sitemap dynamique (pages + catégories avec produits + fiches), robots.txt, OpenGraph/Twitter Cards, JSON-LD produit.
- **PWA** : manifest + service worker, notifications push admin.
- **Pages** : Services, Installation (formulaire devis), Entreprises, Contact, Conseils, Mentions légales, CGV, Confidentialité, Livraison & retours.
- **Bannières** : annonce marquee + bannière cookies, toutes deux configurables.

### Back-office (`/gestion`)
- **Articles** : CRUD produits, multi-photos (★ = principale), vidéo, badges, partage auto **Facebook/Instagram** (Meta).
- **Commandes** : statuts, export CSV · **Clients** : vue consolidée (CA par client).
- **Promos** : codes à pourcentage, usage limité · **Avis** : modération.
- **Newsletter** : envoi de campagnes + code promo de bienvenue.
- **Alertes** : file des demandes « retour en stock ».
- **Contenu** : réalisations, témoignages, conseils, vidéo promo, bannières.
- **Installations** : suivi des demandes de devis Starlink.
- **Statistiques** : CA, commandes, panier moyen, alertes stock.
- **Comptes** : gestion des administrateurs.
- **Réglages** : contact, tarifs/livraison, paiement (MoMo/Orange/Fapshi), réseaux sociaux, emails (Resend), IA (Gemini), analytics (GA4), bannières.
  → Détail complet : [`docs/CONFIGURATION.md`](docs/CONFIGURATION.md)

## Stack technique

| Domaine | Technologie |
|---|---|
| Framework | Next.js 16 — App Router, RSC, Server Actions |
| UI | React 19, Tailwind CSS v4, Base UI, shadcn/ui, Lucide |
| État client | Redux Toolkit (panier, favoris) |
| Base | PostgreSQL (prod) / SQLite (dev) — Drizzle ORM |
| Auth | Auth.js v5 — credentials admin |
| Uploads | **Cloudinary** en prod, table `files` (base64) en fallback |
| IA | Gemini (chat + TTS) — clé côté serveur |
| Emails | Resend (optionnel) |
| Paiement | Fapshi MoMo/Orange (optionnel) |
| Déploiement | Docker `output: standalone` → Dokploy sur VPS + Traefik (HTTPS auto) |

## Architecture

```
┌────────────┐   HTTPS    ┌──────────────┐
│  Navigateur│◄──────────►│   Traefik    │  (Let's Encrypt auto)
└────────────┘            └──────┬───────┘
                                 │ :3000
                      ┌──────────▼───────────┐
                      │  Next.js (container) │──► Cloudinary (images)
                      │   pozeidon-store     │──► Gemini API (assistant)
                      └──────────┬───────────┘──► Fapshi / Resend / Meta
                                 │ SQL
                      ┌──────────▼───────────┐
                      │  Postgres (container)│  réseau interne, non exposé
                      └──────────────────────┘
```

CI/CD : `git push` → webhook GitHub → Dokploy rebuild → déploiement automatique.

## Démarrage en local

```bash
npm install
```

`.env.local` minimal :

```env
DATABASE_URL="dev.db"
AUTH_SECRET="change-moi"          # openssl rand -hex 32
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="admin123"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

```bash
npx tsx scripts/init-dev-db.ts    # tables SQLite + catégories
npm run dev                       # http://localhost:3000 (+ /gestion)
```

### Scripts utiles

```bash
npx drizzle-kit push     # sync schéma
npx drizzle-kit studio   # explorer la base
npx tsc --noEmit         # typecheck
npm run build            # build de prod
```

## Variables d'environnement

| Variable | Requise | Description |
|---|---|---|
| `DATABASE_URL` | Oui | `postgres://…` en prod, `dev.db` en local |
| `AUTH_SECRET` | Oui | Secret de session (64 hex) — sert aussi de clé `x-import-key` |
| `AUTH_URL` / `AUTH_TRUST_HOST` | Prod | `https://pozeidon-eng.com` / `true` (proxy Traefik) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Oui | Premier compte admin |
| `NEXT_PUBLIC_SITE_URL` | Fortement conseillée | URL publique (sitemap, OG, canonical) |
| `CLOUDINARY_*` | Prod | Uploads images/vidéos → CDN |
| `GEMINI_*` | Prod | Assistant IA + voix |
| `UPLOAD_DIR` | Non | Fallback disque pour `/uploads` |

## API utile

| Route | Usage |
|---|---|
| `GET /api/feed` | Flux produits (Google Merchant) |
| `GET /api/admin/seed-catalog` | Relance le seed (session admin) |
| `POST /api/admin/import-products` | Import en masse — header `x-import-key` = `AUTH_SECRET` |
| `DELETE /api/admin/import-products?reference=R1,R2` | Purge par références |
| `POST /api/upload` | Upload image/vidéo (session admin) |
| `POST /api/upload-public` | Upload formulaire installation |

## Déploiement (production actuelle)

| Élément | Valeur |
|---|---|
| Serveur | VPS Ubuntu (Docker Swarm), `51.79.73.254` |
| Orchestrateur | Dokploy (http://51.79.73.254:3000) |
| Domaine | `pozeidon-eng.com` + `www` (DNS Hostinger) |
| SSL | Let's Encrypt via Traefik (auto) |
| Base | Postgres `pozeidon-postgres-*` (réseau interne) |

Au démarrage (`instrumentation.ts` → `lib/init-db.ts`) : création des tables,
catégories par défaut et **seed catalogue** si vide (idempotent).

## Structure

```
app/            routes storefront + admin + api (App Router)
components/     UI : layout/ shop/ cart/ admin/ ui/ contact/
features/       métier : products, orders, admin, assistant, stock-alerts…
lib/            db (Drizzle), settings, constants, social, email, seed-*
public/         statique (logo, images, manifest.json, sw.js)
docs/           CONFIGURATION.md, charte-graphique.md
Dockerfile      image de production standalone
```

## Dépannage

| Symptôme | Vérifier |
|---|---|
| Bad Gateway | Dokploy → Deployments ; `docker service ps <svc> --no-trunc` |
| Images KO | `images.unoptimized: true` dans `next.config.ts` ; uploads Cloudinary si `CLOUDINARY_*` absentes → table `files` |
| Assistant muet | `GEMINI_API_KEY` + `GEMINI_MODEL` valides (test : aistudio.google.com) |
| Emails muets | `resendApiKey` + domaine vérifié (SPF/DKIM dans Hostinger) |
| Paiement en ligne absent | `fapshiEnabled` + clés dans Réglages → Paiement |
