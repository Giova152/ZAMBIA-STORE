# ZAMBIA STORE — Plateforme E-commerce & Personnalisation Textile

Plateforme e-commerce web & mobile responsive dédiée aux tee-shirts d'atelier, coupes oversize lourdes (260 g/m²), polos piqués et personnalisation sur-mesure (flocage, écusson), déployée sur **Vercel** et connectée à **Supabase**, **Stripe**, **FeexPay (Mobile Money)** et **Gmail SMTP / Resend**.

- **Vitrine Web & Mobile (Production)** : https://zambia-store-one.vercel.app
- **Back-office sécurisé** : https://zambia-store-one.vercel.app/zsadmin *(route non exposée sur la vitrine publique)*
- **Dépôt GitHub** : https://github.com/Giova152/ZAMBIA-STORE

---

## Sommaire

1. [Stack technique](#1-stack-technique)
2. [Fonctionnalités effectivement réalisées](#2-fonctionnalités-effectivement-réalisées)
3. [Intégrations complémentaires & Services externes](#3-intégrations-complémentaires--services-externes)
4. [Sécurité & Performance](#4-sécurité--performance)
5. [Difficultés techniques & Choix de conception](#5-difficultés-techniques--choix-de-conception)
6. [Installation & Démarrage local](#6-installation--démarrage-local)
7. [Variables d'environnement](#7-variables-denvironnement)
8. [Vérification](#8-vérification)

---

## 1. Stack technique

| Couche | Technologies |
| :--- | :--- |
| **Frontend & Routing** | Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS (police globale `Inter`) |
| **Rendu 3D & Médias** | Three.js (visualisation 3D WebGL 360°), export vidéo `.webm`, lecteur audio local 3 pistes, `jsPDF` (factures PDF A4) |
| **Base de données, Auth & Storage** | Supabase PostgreSQL + Row Level Security (RLS), Supabase Auth (proxy serveur `/api/auth/customer`), Supabase Storage (`product-images`) |
| **Paiements** | Stripe (Elements + PaymentIntents + remboursements 1 clic + webhooks), FeexPay API v2 Live (Mobile Money XOF + webhooks) |
| **E-mails transactionnels** | Nodemailer (Gmail SMTP) / Resend REST API |
| **Validation & Tests** | Zod, Node Test Runner (`node --test`), ESLint / TypeScript |
| **Hébergement** | Vercel (vitrine + API serverless + back-office `/zsadmin`) |

---

## 2. Fonctionnalités effectivement réalisées

### Vitrine Web, Mobile & PWA
- **Responsive Design & PWA** : adaptation smartphone, tablette et ordinateur, manifeste installable (`public/manifest.webmanifest`), tiroir mobile plein écran, panier latéral coulissant (`CartDrawer`).
- **Multilingue automatique** : détection par pays/navigateur (`FR`, `EN`, `ES`, `PT`) via `src/middleware.ts` et `StoreContext`.
- **Catalogue filtrable (`/catalogue`)** : recherche, catégorie, taille (`XS` à `4XL`), matière, prix max, tri et pilules de couleurs sur une ligne.
- **Fiche produit interactive (`/produit/[slug]`)** :
  - Galerie multi-vues : **Face**, **Dos** (aperçu flocage Nom + Numéro en direct), **Visualisation 3D WebGL** (angles, zoom, jauge de grammage), **Vidéo animée brandée** exportable en `.webm`.
  - Personnalisation complète : tailles (`XS` à `4XL`) avec guide des tailles, matières (coton, lin, polyester, stretch), coupes (col rond, col en V, oversize, polo), flocage dos et écusson brodé.
  - Nomenclature couleurs originale (*Cuivre Lusaka*, *Émeraude Kafue*, *Rouge Turc*, *Rouge Vigne*, *Jaune Safran*, etc.).
  - **Avis clients vérifiés** (`/api/reviews`) : moyenne, badge *Achat vérifié*, réponses officielles de la boutique.
- **Print on Demand & Favoris hybrides** : rotation de créations validées selon les préférences visiteur ; favoris accessibles sans compte puis fusionnés dans `public.user_favorites` à la connexion.
- **Tunnel de commande (`/commande`) & Paiements réels** :
  - **Stripe (Carte bancaire)** : paiement sécurisé via Stripe Elements, plancher technique automatique **0,50 €**.
  - **FeexPay Live (Mobile Money XOF)** : Bénin, Côte d'Ivoire, Togo, Sénégal, Congo — conversion EUR → FCFA (`1 € = 655,957 FCFA`), plancher **100 FCFA**, suivi du push PIN et messages d'erreur traduits en français clair.
  - **Virement bancaire** : coordonnées IBAN/BIC configurables depuis `/zsadmin`.
  - **Codes promo** : remises dynamiques jusqu'à `-98 %`, calcul de livraison offerte et étude de consommation facultative.
- **Confirmation, Facture PDF & Suivi** :
  - **Carte de félicitations** personnalisée selon la motivation d'achat exprimée (`CelebrationCard`).
  - **Facture officielle PDF A4** générée et téléchargée à la demande (`jsPDF`), plus impression dédiée (`/confirmation/[token]`).
  - **Suivi en temps réel (`/suivi`)** : timeline horodatée (*Payée → En préparation → Expédiée → Livrée*).
- **Espace client (`/compte`), SAV (`/sav`), Blog (`/blog`) & Musique** :
  - Comptes clients via proxy `/api/auth/customer` (inscription, connexion, mot de passe oublié, historique, adresses).
  - Tickets SAV avec pièces jointes et notifications e-mail bidirectionnelles.
  - Blog spécialisé tee-shirts monochromes (classique vs oversize, grammages).
  - Lecteur musical intégré (3 pistes WAV locales, contrôle complet lecture/pause/piste/volume).

### Back-office sécurisé (`/zsadmin`)
Interface plein écran dédiée (sans barre publique ni pied de page vitrine) avec modales/toasts personnalisés (`AdminUIProvider`) et **4 rôles cloisonnés** :

| Rôle | Périmètre autorisé |
| :--- | :--- |
| **Administrateur (`admin`)** | Accès complet : tableau de bord, revenus, produits, couleurs, commandes, **remboursements Stripe 1 clic**, SAV, blog, paramètres, équipe & audit. |
| **Gestionnaire commandes & SAV (`order_manager`)** | Préparation et expédition des commandes (adresses, détails, statuts jusqu'à *Livrée*) et réponses SAV. Aucun accès aux finances ni aux remboursements. |
| **Gestionnaire catalogue (`catalog_manager`)** | Produits, variantes, stocks, couleurs et modération des avis. |
| **Gestionnaire de contenu (`content_manager`)** | Articles du blog et file de publication sociale. |

---

## 3. Intégrations complémentaires & Services externes

| Domaine | État actuel | Service externe complémentaire éventuel |
| :--- | :--- | :--- |
| **Remboursement Carte (Stripe)** | **100 % automatique** en 1 clic depuis `/zsadmin` (`stripe.refunds.create`) + webhook `charge.refunded`. | Aucun. |
| **Remboursement Mobile Money (FeexPay)** | Statut et e-mail client gérés dans `/zsadmin` (numéro client visible dans *Détails*). | Les opérateurs Mobile Money n'offrant pas d'API publique de remboursement automatique, le transfert retour s'effectue manuellement sous 24h depuis l'espace FeexPay ou un compte MoMo. |
| **Réseaux sociaux** | File de publication + envoi vers webhook (`SOCIAL_PUBLISH_WEBHOOK_URL`) opérationnels dans `/zsadmin`. | Brancher un connecteur (Make, Zapier ou Meta Graph API) pour publier automatiquement sans action manuelle dans les groupes/pages. |
| **E-mails transactionnels** | **Gmail SMTP** actif en production (nouvelles ventes admin, suivi client, avis après livraison, SAV, mot de passe). | Pour un très fort volume (> quelques centaines d'e-mails/jour) ou un domaine propre, configurer **Resend** (`RESEND_API_KEY` + domaine vérifié). |
| **Vidéo produit** | Rendu animé `.webm` généré nativement dans le navigateur. | Brancher une API cloud tierce (`VIDEO_PROVIDER_API_KEY`) pour des rendus vidéo IA externes. |

---

## 4. Sécurité & Performance

- **Protection CSRF** : blocage dans `src/middleware.ts` des mutations `/api/*` cross-origin (hors webhooks signés).
- **En-têtes HTTP** : `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy: same-origin`, `Permissions-Policy`.
- **Rate Limiting** : limitation par IP sur auth admin, auth client, paiements, commandes, recherche de suivi `/api/orders`, tickets SAV `/api/tickets*` et avis `/api/reviews`.
- **Authentification & Données** : cookies admin `HttpOnly` signés HMAC-SHA256 (`timingSafeEqual`), mots de passe staff hachés `scrypt`, validation `zod` stricte, vérification binaire (*magic bytes* JPEG/PNG/WEBP) sur l'upload d'images, RLS active sur Supabase.
- **Performance** : images locales compressées, cache Edge sur `GET /api/store` (`s-maxage=30, stale-while-revalidate=300`), cache 1 an sur `/images/*`, hydratation instantanée via `sessionStorage`, chargement différé de `jsPDF`.

---

## 5. Difficultés techniques & Choix de conception

1. **Timeouts réseau (`ERR_TIMED_OUT`) vers `*.supabase.co` sur certains FAI** : création du proxy serveur même-origine `POST /api/auth/customer` avec gestion de session résiliente dans `StoreContext`.
2. **Livraison Gmail en Boîte de réception sur auto-envoi & rebonds** : routage `+zambia` sur Gmail SMTP pour éviter le classement silencieux dans *Messages envoyés*, et filtrage des adresses fictives par défaut (`@zambia-store.com/demo`).
3. **Cohérence des codes promo jusqu'à -98 % avec les minimums passerelles** : application automatique des planchers réels (**0,50 €** Stripe, **100 FCFA** FeexPay) côté client et lors de la vérification serveur.
4. **Facturation PDF fidèle sans capture d'écran** : génération directe d'un PDF A4 officiel via `jsPDF` (chargé au clic) + impression isolée par `iframe` dédiée.
5. **Classes Tailwind dynamiques dans `src/lib/`** : ajout explicite de `./src/lib/**/*` dans `tailwind.config.ts` et fond de secours `bg-zinc-950` sur la carte de confirmation.

---

## 6. Installation & Démarrage local

```bash
git clone https://github.com/Giova152/ZAMBIA-STORE.git
cd ZAMBIA-STORE
npm install
cp .env.example .env.local
```

Renseignez les variables dans `.env.local` (ou laissez `NEXT_PUBLIC_DATA_MODE=demo` pour tester en local avec `data/runtime-store.json`), puis lancez :

```bash
npm run typecheck
npm test
npm run build
npm run start
```

- **Vitrine locale** : `http://localhost:3000`
- **Back-office local** : `http://localhost:3000/zsadmin`

---

## 7. Variables d'environnement

Consultez [`.env.example`](.env.example) pour le détail complet :

| Groupe | Variables principales | Rôle |
| :--- | :--- | :--- |
| **Admin & Session** | `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `EDITOR_EMAIL`, `EDITOR_PASSWORD`, `SESSION_SECRET` | Authentification et signatures des sessions `/zsadmin` |
| **Supabase** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_DATA_MODE` | Base PostgreSQL, Auth clients, Favoris & Storage |
| **Stripe** | `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Paiements carte, remboursements & webhooks |
| **FeexPay (MoMo)** | `FEEXPAY_API_KEY`, `FEEXPAY_SHOP_ID`, `FEEXPAY_MODE`, `FEEXPAY_WEBHOOK_SECRET`, `FEEXPAY_EUR_TO_XOF` | Paiements Mobile Money XOF & webhooks |
| **E-mails** | `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL` | Notifications commandes, factures, suivi, SAV & relances |

---

## 8. Vérification

```bash
npm run typecheck   # Vérification TypeScript stricte (0 erreur)
npm test            # 16 tests unitaires (sécurité, tarification, webhooks, e-mails, schéma Supabase)
npm run build       # Build de production Next.js (32 routes + Middleware)
```
