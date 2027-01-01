# ZAMBIA STORE — Plateforme E-commerce Officielle & Personnalisation

Plateforme e-commerce web & mobile responsive (**Next.js 15 + React 19 + TypeScript + Tailwind CSS**) dédiée aux tee-shirts d'atelier, coupes oversize lourdes (260 g/m²), polos piqués et flocage sur-mesure, déployée sur **Vercel** et connectée à **Supabase**, **Stripe**, **FeexPay (Mobile Money)** et **Resend**.

- **Site en production** : `https://zambia-store-one.vercel.app`
- **Back-office sécurisé** : `https://zambia-store-one.vercel.app/zsadmin` *(route non exposée publiquement sur la vitrine)*

---

## Stack technique & Sécurité

- **Framework** : Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS (police globale **Inter**)
- **Expérience Mobile Native (PWA)** :
  - Manifeste PWA (`public/manifest.webmanifest`), barre d'application mobile (`MobileAppBar`), tiroir latéral plein écran avec fond assombri (`Navbar`), filtres mobiles *bottom-sheet*, galerie produit bord-à-bord et barre d'ajout sticky
- **Multilingue automatique** : détection automatique par pays/navigateur (`FR`, `EN`, `ES`, `PT`) via `src/middleware.ts` et `StoreContext`
- **Sécurité** :
  - Back-office (`/zsadmin`) protégé par **cookie `HttpOnly` signé HMAC-SHA256** (`src/lib/auth-session.ts`) + limitation anti-brute-force (`/api/auth/admin`)
  - Middleware Next.js (`src/middleware.ts`) bloquant en amont les appels non authentifiés à `/api/admin` et appliquant les en-têtes HTTP de sécurité (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`)
  - Validation serveur stricte `zod` sur toutes les routes API
  - **Aucune donnée de carte bancaire ou CVC** n'est envoyée ni stockée sur le serveur
  - Vérification cryptographique **HMAC-SHA256** des webhooks **Stripe** (`/api/webhooks/stripe`) et **FeexPay** (`/api/webhooks/feexpay`), avec revérification serveur du statut et du montant des paiements avant création de commande
  - Rate limiting ciblé sur l'authentification back-office et les mutations de paiement (`src/middleware.ts`)
- **Base de données, Auth & Stockage (Supabase)** :
  - PostgreSQL + Row Level Security (RLS) (`public.store_state`, `public.store_settings`, `public.orders`, `public.order_items`, `public.support_tickets`, `public.support_messages`, `public.profiles`, `public.user_favorites`)
  - **Supabase Auth** pour la création de comptes clients, connexion multi-appareils, réinitialisation de mot de passe et trigger automatique `on_auth_user_created`
  - **Supabase Storage** (bucket public `product-images`) pour l'upload permanent des photos produits depuis `/zsadmin`
  - Bascule transparente sur `data/runtime-store.json` en développement local

---

## Fonctionnalités développées

### Vitrine & Parcours Client
- **Accueil éditorial** : hero studio réaliste, réassurance (**Livraison offerte dès 80 €**, **Flocage sur-mesure**, **Garanti 30 jours satisfait ou remboursé**, **Paiement sécurisé**), catégories visuelles, bestsellers, section **Print on Demand** (rotation de designs validés à chaque chargement) et **Le Journal ZAMBIA**
- **Catalogue filtrable (`/catalogue`)** : recherche, catégorie, taille, matière, prix max, tri et pilules de couleurs sur une ligne fluide
- **Fiche produit (`/produit/[slug]`)** :
  - Galerie multi-vues : **Face**, **Dos** (aperçu flocage Nom + Numéro en direct), **Visualisation 3D WebGL** (4 angles + zoom + jauge de grammage), **Vidéo animée brandée** exportable en `.webm`
  - Personnalisation complète : coupes, matières, tailles (`XS` à `4XL`) avec guide des tailles, nomenclature couleurs originale (*Cuivre Lusaka*, *Émeraude Kafue*, *Rouge Turc*, *Rouge Vigne*, *Jaune Safran*, etc.), flocage dos et écusson brodé
  - **Avis clients vérifiés** (`/api/reviews`, `ProductReviewsSection`) : vraie moyenne en étoiles, badge **Achat vérifié**, réponses officielles de la boutique et formulaire de dépôt d'avis
- **Tunnel de commande (`/commande`)** :
  - **Carte bancaire** : Stripe Elements réel (`/api/payments/stripe`)
  - **Mobile Money (FeexPay API v2 Live)** : `/api/payments/feexpay` + webhook `/api/webhooks/feexpay` — Bénin (MTN MoMo, Moov Money, Celtiis Cash), Côte d'Ivoire (MTN, Orange, Moov), Togo (Mixx/TMoney, Moov), Sénégal (Orange, Free), Congo (MTN), conversion automatique EUR → **FCFA (XOF)**, suivi temps réel du push PIN et traduction claire des messages d'erreur
  - **Virement bancaire** : coordonnées IBAN/BIC pilotées depuis `/zsadmin`
  - Codes promo dynamiques, étude de consommation facultative, **carte de félicitations personnalisée** et **reçu officiel imprimable / PDF** (`/confirmation/[token]`)
- **Espace client (`/compte`)** : inscription / connexion **Supabase Auth**, mot de passe oublié, historique des commandes, bouton *Recommander* et **favoris hybrides** (navigation libre sans compte + fusion automatique dans `public.user_favorites` à la connexion)
- **Suivi (`/suivi`), SAV (`/sav`), Blog (`/blog`), Ambiance musicale** (3 pistes originales WAV locales *Lusaka Sunset*, *Kafue Morning Breeze*, *Atelier Velvet* ; lecteur complet lecture/pause/stop, piste précédente/suivante, volume, progression, playlist et Media Session, sans lecture automatique avec son), **Relance panier abandonné** (`/api/retargeting`), **Icônes réseaux sociaux officielles** en pied de page (Instagram, Facebook, TikTok, WhatsApp, X)

### Back-office sécurisé (`/zsadmin`)
- **Interface pro** : notifications popup centrées + modales de confirmation (`AdminUIProvider`), zéro `alert()` / `confirm()` natif
- **Tableau de bord** : CA, commandes récentes, alertes stock faible (réapprovisionnement `+15` en 1 clic) et **Synthèse Étude de consommation** (répartition des motivations d'achat et commentaires clients)
- **Produits & Stocks** : CRUD complet, upload photos Face/Dos vers **Supabase Storage**, édition prix/stock par variante `SKU`
- **Couleurs** : nomenclature commerciale + HEX + workflow `Brouillon → Validé → Publié → Archivé`
- **Commandes** : mise à jour des statuts avec confirmation, notification e-mail client + copie admin (vente confirmée, expédition, livraison, annulation, remboursement), retour explicite sur l'envoi de l'e-mail et bouton **Voir le reçu** direct
- **SAV & Avis clients** : suivi/réponse tickets SAV + modération des avis (Publier / Masquer / Supprimer / Réponse officielle)
- **Blog & Publication sociale** : création, édition, publication/dépublication d'articles + file de publication sociale avec copie rapide (texte + lien)
- **Paramètres Boutique** : tarifs et seuil de livraison, frais flocage/écusson, CRUD complet des **codes promo** et relance panier, textes vitrine, ambiance musicale, liens réseaux sociaux pied de page, IBAN/BIC, **diagnostic e-mail Resend + bouton d'envoi d'e-mail de test** (expéditeur, destinataires admin, variables manquantes)
- **Utilisateurs & Audit** : journalisation des actions critiques

---

## Démarrage local

```bash
npm install
npm run typecheck
npm test
npm run build
npm run start
```

- **Vitrine** : `http://localhost:3000`
- **Back-office** : `http://localhost:3000/zsadmin`

---

## Variables d'environnement (Vercel / `.env.local`)

Consultez [.env.example](.env.example) pour la liste complète :

| Groupe | Variables | Rôle |
| :--- | :--- | :--- |
| **Admin & Session** | `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `EDITOR_EMAIL`, `EDITOR_PASSWORD`, `SESSION_SECRET` | Authentification sécurisée `/zsadmin` |
| **Supabase** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_DATA_MODE=supabase` | Base PostgreSQL, Auth clients, Favoris & Storage photos |
| **Stripe** | `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Paiements par carte bancaire |
| **FeexPay (MoMo)** | `FEEXPAY_API_KEY`, `FEEXPAY_SHOP_ID`, `FEEXPAY_MODE`, `FEEXPAY_WEBHOOK_SECRET`, `FEEXPAY_EUR_TO_XOF` | Paiements Mobile Money Afrique de l'Ouest & Centrale (XOF) |
| **E-mails (Gmail SMTP / Resend)** | `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL` | Confirmations client, facture, suivi, SAV, réinitialisation mot de passe, relances panier & alertes admin sur nouvelle vente |

---

## État des intégrations (Réalisé vs Services externes)

### Fonctionnalités 100 % réalisées et opérationnelles
- **Boutique & Personnalisation** : catalogue dès 1 €, coupes, tailles (`XS` à `4XL`), matières, nomenclature couleurs avec workflow de validation, flocage/écusson, rendu 3D WebGL, vidéo animée `.webm` et lecteur musical 3 pistes.
- **Paiements & Remboursements** : **Stripe** (carte bancaire, min 0,50 €, remboursement réel en 1 clic depuis `/zsadmin` + webhook `charge.refunded`) et **FeexPay Live** (Mobile Money XOF, min 100 FCFA, webhook HMAC-SHA256).
- **Comptes clients, Suivi, SAV & Facturation** : authentification via proxy `/api/auth/customer`, favoris hybrides, suivi `/suivi` temps réel, SAV `/sav` avec pièces jointes, **facture PDF A4 (`jsPDF`)**, carte de félicitations adaptée à l'étude de consommation.
- **Back-office `/zsadmin` & Sécurité** : 4 rôles cloisonnés (`admin`, `order_manager`, `catalog_manager`, `content_manager`), CSRF cross-origin, CSP/HSTS/COOP, rate limiting, vérification *magic bytes* des images, sessions `HttpOnly` HMAC-SHA256 et RLS Supabase.

### Fonctionnalités nécessitant un service externe complémentaire
- **Remboursement Mobile Money (FeexPay)** : les opérateurs Mobile Money ne permettent pas de remboursement automatique par simple API publique ; le transfert retour s'effectue manuellement vers le numéro client (affiché dans `/zsadmin`) sous 24h avant de passer le statut à *Remboursée*.
- **Publication automatisée sur les réseaux sociaux** : la file de publication et l'envoi webhook (`SOCIAL_PUBLISH_WEBHOOK_URL`) sont prêts dans `/zsadmin`, mais la publication directe sans intervention vers Facebook/Instagram/WhatsApp nécessite de brancher un connecteur externe (Make, Zapier ou Meta Graph API).
- **E-mailing à très fort volume / domaine personnalisé** : Gmail SMTP assure l'envoi en production ; au-delà de plusieurs centaines d'e-mails/jour ou avec un domaine propre, il suffit de renseigner `RESEND_API_KEY` + domaine vérifié.
- **Génération vidéo IA cloud** *(optionnel)* : l'export vidéo `.webm` fonctionne nativement dans le navigateur ; un service tiers (`VIDEO_PROVIDER_API_KEY`) peut être branché en complément.

---

## Difficultés techniques rencontrées & Choix de conception

1. **Timeouts réseau (`ERR_TIMED_OUT`) depuis certains FAI vers `*.supabase.co`** : mise en place d'un proxy d'authentification même-origine (`POST /api/auth/customer`) avec client serveur et gestion de session résiliente dans `StoreContext`.
2. **Filtrage Gmail sur l'auto-envoi admin & rebonds d'adresses fictives** : routage `+zambia` pour garantir l'arrivée des alertes de nouvelles ventes en Boîte de réception et filtrage automatique des adresses par défaut `@zambia-store.com/demo`.
3. **Planchers techniques distincts par passerelle avec codes promo jusqu'à -98 %** : application automatique et transparente côté client/serveur du minimum **0,50 €** sur Stripe et **100 FCFA** sur FeexPay (`1 € = 655,957 FCFA`).
4. **Facture PDF fiable sur mobile et desktop** : remplacement de l'export HTML / capture écran par une génération PDF A4 native à la demande via `jsPDF` (chargé uniquement au clic pour préserver le bundle initial).
5. **Performance & Bundle** : compression des visuels locaux (`public/images/`), cache Edge `s-maxage=30` sur `/api/store` et hydratation instantanée via `sessionStorage`.

---

## Vérification

- `npm run typecheck` — Vérification TypeScript stricte
- `npm test` — Tests unitaires (sécurité, schéma Supabase, règles de prix/livraison, garde-fous paiement & confidentialité)
- `npm run build` — Build de production Next.js (32 routes + Middleware)
