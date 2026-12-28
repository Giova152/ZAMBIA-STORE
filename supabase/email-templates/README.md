# E-mails d'authentification ZAMBIA STORE (Supabase Auth)

Par défaut, Supabase envoie des e-mails génériques (et en nombre très limité)
via son SMTP interne. Pour des e-mails professionnels à ta marque :

## 1. Configurer un SMTP personnalisé (Resend)

Dans **Supabase Dashboard → Authentication → SMTP Settings** :

| Champ | Valeur |
| --- | --- |
| Enable Custom SMTP | ON |
| Sender email | `noreply@zambia-store.com` (domaine vérifié dans Resend) |
| Sender name | `ZAMBIA STORE` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | Ta clé API Resend (`re_...`) |

> Resend doit avoir vérifié le domaine expéditeur (SPF + DKIM dans DNS).
> Tu peux réutiliser la même clé `RESEND_API_KEY` que les autres e-mails du site.

## 2. Coller les templates personnalisés

Dans **Supabase Dashboard → Authentication → Email Templates** :

| Template Supabase | Fichier à coller | Objet suggéré |
| --- | --- | --- |
| Confirm signup | `confirm-signup.html` | `Confirmez votre compte ZAMBIA STORE` |
| Reset password | `reset-password.html` | `Réinitialisez votre mot de passe ZAMBIA STORE` |

Les fichiers contiennent les variables Supabase `{{ .Email }}` et
`{{ .ConfirmationURL }}` : ne pas les modifier.

## 3. URL de redirection

Dans **Authentication → URL Configuration** :

- **Site URL** : `https://zambia-store-one.vercel.app`
- **Redirect URLs** :
  - `https://zambia-store-one.vercel.app/compte`
  - `http://localhost:3000/compte` (développement)

## 4. Sujet / expéditeur des autres e-mails

Les e-mails transactionnels de l'application (confirmation de commande, suivi,
SAV, relance panier) passent déjà par Resend via `RESEND_API_KEY` et
`EMAIL_FROM` (voir `.env.example`). Utilise le même domaine vérifié pour
`EMAIL_FROM`, par exemple `ZAMBIA STORE <noreply@zambia-store.com>`.
