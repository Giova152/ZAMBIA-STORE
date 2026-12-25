# ZAMBIA STORE — Plateforme E-commerce Officielle & Personnalisation

Plateforme e-commerce web & mobile responsive dédiée aux tee-shirts d'atelier, coupes oversize lourdes (260 g/m²), polos piqués et flocage sur-mesure.

## Stack technique & Sécurité

- **Application** : Next.js 15 (App Router) + React 19 + TypeScript
- **Design System & Mobile App Experience** : Tailwind CSS, arrière-plans photographiques réalistes, verre dépoli, **PWA installable** (`public/manifest.webmanifest`), barre de navigation basse mobile (`MobileAppBar`), galerie produit bord-à-bord et barre d'ajout sticky sur mobile
- **Sécurité des routes** :
  - Authentification back-office (`/admin`) par **cookie `HttpOnly` signé HMAC-SHA256** (`src/lib/auth-session.ts`) avec vérification en temps constant et protection anti-brute-force (`/api/auth/admin`)
  - **Middleware Next.js** (`src/middleware.ts`) bloquant en amont les appels non authentifiés à `/api/admin` et appliquant les en-têtes HTTP de sécurité (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`)
  - Validation serveur stricte `zod` sur toutes les routes API
  - **Aucune donnée de carte bancaire ou CVC** n'est envoyée ni stockée sur le serveur
- **Base de données** : Schéma **Supabase PostgreSQL + Row Level Security (RLS)** complet (`supabase/schema.sql`), avec persistance locale immédiate (`data/runtime-store.json`) pour exécution autonome

## Démarrage local

```bash
npm install
npm run build
npm run start
```

- **Vitrine Web & Mobile** : `http://localhost:3000`
- **Back-office sécurisé** : `http://localhost:3000/admin` (identifiants configurables dans `.env.local` : `ADMIN_EMAIL` / `ADMIN_PASSWORD` et `EDITOR_EMAIL` / `EDITOR_PASSWORD` ; par défaut en local : `admin@zambia-store.com` / `ZambiaAdmin2026!`)

## 1. Fonctionnalités développées et opérationnelles

### Expérience Web & Mobile responsive
- Accueil éditorial avec fonds studio réalistes, catégories visuelles, bestsellers et section **Print on Demand** (rotation automatique de designs validés à chaque chargement + préférences explicites effaçables)
- Catalogue filtrable (recherche, catégorie, taille, couleur, matière, prix max, tri) avec tiroir de filtres mobile (*bottom-sheet*)
- Fiche produit mobile-first inspirée du parcours vestiaire :
  - Galerie multi-vues : **Face**, **Dos** (aperçu flocage Nom + Numéro en direct), **Visualisation 3D WebGL** (4 angles rapides + zoom + jauge de grammage), **Vidéo animée brandée** (exportable en `.webm` directement dans le navigateur)
  - Sélection complète : styles (`Col rond`, `Col V`, `Oversize`, `Polo`), matières (`Coton bio peigné`, `Polyester technique`, `Lin naturel`, `Coton Stretch`, `Coton lourd 260g`, `Coton piqué`), tailles (`XS` → `4XL`) avec guide des tailles, nomenclature couleurs originale (*Rouge Turc*, *Rouge Vigne*, *Jaune Safran*, *Cuivre Lusaka*, *Émeraude Kafue*, etc.)
  - Gestion dynamique des quantités dans la fiche produit, le panier tiroir latéral, `/panier`, `/commande` et via le bouton *Modifier / Recommander* dans `/compte`
- Tunnel de commande en 3 étapes (`Panier` → `Livraison & Paiement` → `Confirmation & Reçu`) :
  - Paiement Carte bancaire (formatage + détection Visa/Mastercard + étape 3D Secure), Mobile Money (Orange, MTN, Airtel, Wave) et Virement bancaire (IBAN/BIC)
  - Codes promo (`ZAMBIA10`, `ATELIER15`)
  - Étude de consommation facultative avec consentement + **Carte de félicitations personnalisée** + **Reçu officiel téléchargeable / imprimable**
- Suivi de commande (`/suivi` par lien sécurisé ou référence + e-mail), Espace client & Favoris (`/compte`), SAV complet avec pièces jointes contrôlées + FAQ (`/sav`), Blog spécialisé bilingue FR/EN (`/blog`), Ambiance musicale contrôlable sans lecture auto, Pages légales (`/legal`)
- Retargeting paniers abandonnés (`CartRetargetingBanner` + `/api/retargeting`)

### Interface d'administration sécurisée (`/admin`)
- Tableau de bord (CA, commandes récentes, tickets SAV ouverts, alertes stock faible ≤ 3)
- **CRUD complet Produits, Prix & Stocks** : créer, modifier (titre, prix de base avec synchronisation variantes, grammage, catégorie, statut, mise en avant), éditer prix/stock par variante (`SKU`) et supprimer
- **Nomenclature Couleurs** : création, édition en ligne du nom commercial + HEX, workflow `Brouillon → Valider → Publier → Archiver`
- **Commandes & SAV** : gestion des statuts, notes internes, accès au reçu, réponses aux tickets SAV
- **Blog, Publication sociale & Audit** : publication d'articles FR/EN, file sociale avec repli partage manuel, utilisateurs et journal d'audit

## 2. Intégrations complémentaires pour exploitation commerciale à grande échelle

| Domaine | État actuel | Prérequis pour la mise en production finale |
| :--- | :--- | :--- |
| **Base de données & Auth** | Schéma SQL + RLS prêts (`supabase/schema.sql`), persistance locale active | Renseigner `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` et `NEXT_PUBLIC_DATA_MODE=supabase` |
| **Paiement réel** | Tunnel complet + `/api/payments` sécurisé sans stockage carte | Brancher un compte marchand réel (Stripe, CinetPay, PayGate ou Mobile Money local) via clés API serveur |
| **E-mails transactionnels & Relances** | Journalisés côté serveur (`/api/orders`, `/api/retargeting`) | Connecter `RESEND_API_KEY` (ou SendGrid/Brevo) + domaine vérifié SPF/DKIM |
| **Print-on-Demand & Logistique** | Flux catalogue & personnalisation opérationnels | Connecter l'API du fournisseur textile / atelier d'impression (Printful, Gelato ou atelier local) et tarifs transporteurs par zone |
| **Modèles 3D `.glb` & Vidéo IA** | Viewer Three.js WebGL + export vidéo animée `.webm` local opérationnels | Fournir les fichiers `.glb/.gltf` définitifs par modèle et, si génération vidéo IA souhaitée, configurer `VIDEO_PROVIDER_API_KEY` |
| **Publication auto réseaux sociaux** | File de publication + partage manuel en repli dans `/admin` | Comptes professionnels Meta/TikTok/X validés + autorisations API officielles (les groupes Facebook restent soumis aux restrictions API) |

## Vérification

- `npm run typecheck` — Vérification TypeScript stricte
- `npm test` — Tests unitaires
- `npm run build` — Build de production Next.js (20 routes + Middleware)
# ZAMBIA-STORE
