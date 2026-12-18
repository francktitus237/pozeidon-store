# Guide de configuration — Pozeidon Store

Toutes les configurations possibles du site, où les trouver et comment les obtenir.
Deux niveaux : **variables d'environnement** (serveur, dans Dokploy) et **Réglages admin** (`/gestion/reglages`, sans redéploiement).

---

## 1. Variables d'environnement (Dokploy → Application → Environment)

| Variable | Rôle | Où l'obtenir |
|---|---|---|
| `DATABASE_URL` | Connexion Postgres | Automatique (service Dokploy interne) |
| `AUTH_SECRET` | Signature des sessions admin (64 hex) | `openssl rand -hex 32` |
| `AUTH_URL` | URL canonique du site | `https://pozeidon-eng.com` |
| `AUTH_TRUST_HOST` | Faire confiance au reverse proxy | `true` (obligatoire derrière Traefik) |
| `NEXT_PUBLIC_SITE_URL` | URL publique (SEO, sitemap, OG) | `https://pozeidon-eng.com` |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Identifiants du 1er compte admin | Choisir un mot de passe **fort** — puis le changer dans `/gestion/comptes` |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Hébergement des images produits | console.cloudinary.com → Settings → API Keys |
| `GEMINI_API_KEY` | Assistant IA + synthèse vocale | aistudio.google.com → Get API key |
| `GEMINI_MODEL` | Modèle texte | `gemini-2.5-flash` (recommandé) |
| `GEMINI_TTS_MODEL` | Modèle voix | `gemini-2.5-flash-preview-tts` |
| `GEMINI_TTS_VOICE` | Voix | `Aoede` (ou Kore, Charon…) |
| `UPLOAD_DIR` | Dossier uploads si Cloudinary absent | Optionnel |

> ⚠️ Toute modification d'une variable d'env → **Redeploy** dans Dokploy.

---

## 2. Réglages admin (`/gestion/reglages`) — sans redéploiement

### 2.1 Contact
Champs : `whatsapp`, `phone`, `address`, `hours`.
Utilisés par : footer, page Contact, assistant IA, mentions légales, CGV.

### 2.2 Tarifs & livraison (`TariffsConfig`)
| Champ | Effet |
|---|---|
| `deliveryCities` | Liste des villes + frais par ville au checkout |
| `codCities` | Villes où « paiement à la livraison » est proposé |
| `otherCityEnabled` | Autorise les villes hors liste (expédition) |
| `localDelay` / `otherDelay` | Délais affichés (ex. « 24-72 h », « 3-7 jours ») |
| `installation` | Options d'installation payantes (`key/label/price`) proposées au checkout |

### 2.3 Paiement (`PaymentConfig`)
| Champ | Effet |
|---|---|
| `momoEnabled` + `momoNumber` + `momoInstructions` | Affiche le paiement MTN Mobile Money (numéro + consignes au client) |
| `orangeEnabled` + `orangeNumber` + `orangeInstructions` | Idem Orange Money |
| `codEnabled` | Paiement à la livraison |
| `fapshiEnabled` + `fapshiApiUser` + `fapshiApiKey` | **Paiement en ligne réel** Momo/Orange via Fapshi |

#### Obtenir Fapshi (paiement en ligne)
1. Compte marchand sur https://fapshi.com (validation KYC ~24-48 h)
2. Dashboard → API → copier `API User` + `API Key`
3. Coller dans Réglages → Paiement → activer
4. Le checkout propose alors le paiement direct Momo/Orange avec écran d'attente animé

### 2.4 Réseaux sociaux (`SocialConfig`)
| Champ | Effet |
|---|---|
| `metaAccessToken` | Token Meta → débloque le publipostage auto |
| `facebookPageId` + `facebookEnabled` | Page FB cible + publication auto des nouveaux produits |
| `instagramUserId` + `instagramEnabled` | Compte IG pro + publication auto |
| `facebookUrl` / `instagramUrl` | Liens affichés dans le footer |

#### Obtenir le token Meta (Facebook + Instagram)
1. https://developers.facebook.com → créer une app « Business »
2. Ajouter les produits **Facebook Login** + **Instagram Graph API**
3. Graph API Explorer → **User Token** avec permissions :
   `pages_manage_posts`, `pages_read_engagement`, `instagram_basic`, `instagram_content_publish`
4. Coller le token dans Réglages → Réseaux sociaux → le formulaire **liste tes Pages** automatiquement → choisir la page + activer
5. Pour un token **longue durée** (60 jours) : échanger via `oauth/access_token?grant_type=fb_exchange_token`
6. Ensuite : chaque produit créé dans `/gestion/articles` avec « Partager FB/IG » coché → post auto (image + prix + lien)

### 2.5 Emails (`EmailConfig`)
| Champ | Effet |
|---|---|
| `resendApiKey` | Active TOUS les emails : confirmation commande, changement de statut, newsletter, alertes retour en stock |
| `fromEmail` | Expéditeur (ex. `commandes@pozeidon-eng.com` — domaine à vérifier chez Resend) |
| `orderConfirmationEnabled` | Email de confirmation à chaque commande |

#### Obtenir Resend
1. https://resend.com → compte gratuit (3 000 emails/mois)
2. API Keys → Create → copier `re_…`
3. Domains → ajouter `pozeidon-eng.com` → créer les enregistrements DNS (DKIM/SPF) dans Hostinger
4. Coller la clé dans Réglages → Emails

### 2.6 Assistant IA (`AiConfig`)
| Champ | Effet |
|---|---|
| `geminiApiKey` | Clé serveur (jamais exposée au client) |
| `model` | Modèle de chat |
| `ttsModel` / `ttsVoice` | Lecture vocale des réponses |

L'assistant lit le **catalogue en direct à chaque question** : noms, prix, stock,
liens produits, descriptions, nouveautés, meilleures ventes, coordonnées,
villes de livraison. Toute modification produit est connue instantanément.

### 2.7 Analytics (`AnalyticsConfig`)
| Champ | Effet |
|---|---|
| `gaId` | ID Google Analytics 4 (`G-XXXXXXX`) → mesure d'audience avec consentement cookies |

Obtenir : https://analytics.google.com → créer une propriété GA4 → Data stream → copier le Measurement ID.

### 2.8 Bannière d'annonce (`Announcement`)
Texte défilant en haut du site : `text`, `link`, `enabled`, `bg` (couleur).

### 2.9 Bannière cookies (`CookieBanner`)
`enabled`, `text`, `acceptLabel`, `declineLabel`, `policyLink`.

---

## 3. Autres sections admin

| Page | Ce qu'on y configure |
|---|---|
| `/gestion/articles` | Produits : CRUD, multi-photos, vidéo, promo, stock, partage FB/IG |
| `/gestion/categories` | Catégories + image de catégorie |
| `/gestion/commandes` | Statuts, export CSV |
| `/gestion/promos` | Codes promo (pourcentage, usage limité) |
| `/gestion/avis` | Modération des avis clients |
| `/gestion/newsletter` | Campagnes email (+ `welcomeCode` promo de bienvenue) |
| `/gestion/alertes` | Demandes « me prévenir au retour en stock » |
| `/gestion/bannieres` | Bannières/hero du site |
| `/gestion/contenu` | Réalisations, témoignages, conseils, vidéo promo |
| `/gestion/installations` | Demandes d'installation Starlink |
| `/gestion/comptes` | Comptes admin (⚠️ changer le mot de passe par défaut) |
| `/gestion/statistiques` | CA, commandes, panier moyen, alertes stock |

---

## 4. Intégrations externes — tableau récapitulatif

| Service | Variable/réglage | Statut prod | Coût |
|---|---|---|---|
| Cloudinary | env `CLOUDINARY_*` | ✅ Actif (`tai6snho`) | Gratuit ≤ 25 Go |
| Gemini (IA) | env `GEMINI_*` | ✅ Actif | Gratuit ≤ quota API |
| Fapshi (paiement) | Réglages → Paiement | ⏳ Compte à créer | ~2-3 %/transaction |
| Resend (emails) | Réglages → Emails | ⏳ Compte à créer | Gratuit ≤ 3 000/mois |
| Meta (FB/IG) | Réglages → Réseaux sociaux | ⏳ Token à créer | Gratuit |
| GA4 (stats) | Réglages → Analytics | ⏳ ID à créer | Gratuit |

---

## 5. Import en masse de produits

`POST /api/admin/import-products` — header `x-import-key` = `AUTH_SECRET`.

```json
{ "products": [
  { "name": "…", "price": 40000, "categoryId": "accessoires-starlink",
    "stock": 10, "description": "…", "images": ["https://res.cloudinary.com/…"] }
] }
```

`DELETE` avec `?reference=R1,R2` purge des produits par référence (utile pour les démos `GLT-*`).
