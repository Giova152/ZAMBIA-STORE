# Modèles d'e-mails Supabase Auth — ZAMBIA STORE

Ouvrez : **https://supabase.com/dashboard/project/vbkclqhobjlibacyffpx/auth/templates**

Pour chaque onglet ci-dessous, copiez l'**Objet (Subject)** et le **Corps HTML (Message Body)** puis cliquez sur **Save**.

---

## 1. Confirm signup (Confirmation de création de compte)

**Objet (Subject) :**
```
ZAMBIA STORE — Confirmez votre inscription
```

**Corps HTML (Message Body) :**
```html
<div style="font-family:Inter,system-ui,-apple-system,sans-serif;background:#f6f3ee;padding:32px 16px;color:#0a0a0b;">
  <div style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e4e4e7;overflow:hidden;">
    <div style="background:#0a0a0b;padding:22px 24px;color:#ffffff;">
      <div style="font-size:16px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;">ZAMBIA STORE</div>
      <div style="font-size:12px;color:#d4d4d8;margin-top:4px;">Bienvenue dans votre espace client</div>
    </div>
    <div style="padding:26px 24px;font-size:14px;line-height:1.65;color:#27272a;">
      <p style="margin-top:0;">Bonjour,</p>
      <p>Merci d'avoir créé votre compte chez <strong>ZAMBIA STORE</strong>.</p>
      <p>Cliquez sur le bouton ci-dessous pour confirmer votre adresse e-mail et accéder à vos favoris synchronisés, vos commandes et vos factures :</p>
      <p style="margin:24px 0;">
        <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:0.04em;">Confirmer mon compte</a>
      </p>
      <p style="font-size:12px;color:#71717a;">Si vous n'êtes pas à l'origine de cette inscription, vous pouvez ignorer cet e-mail en toute sécurité.</p>
    </div>
    <div style="background:#fafafa;border-top:1px solid #f4f4f5;padding:16px 24px;font-size:11px;color:#71717a;">
      ZAMBIA STORE — Maison textile &amp; personnalisation · <a href="{{ .SiteURL }}" style="color:#71717a;">Accéder à la boutique</a>
    </div>
  </div>
</div>
```

---

## 2. Reset Password (Mot de passe oublié)

**Objet (Subject) :**
```
ZAMBIA STORE — Réinitialisation de votre mot de passe
```

**Corps HTML (Message Body) :**
```html
<div style="font-family:Inter,system-ui,-apple-system,sans-serif;background:#f6f3ee;padding:32px 16px;color:#0a0a0b;">
  <div style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e4e4e7;overflow:hidden;">
    <div style="background:#0a0a0b;padding:22px 24px;color:#ffffff;">
      <div style="font-size:16px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;">ZAMBIA STORE</div>
      <div style="font-size:12px;color:#d4d4d8;margin-top:4px;">Sécurité du compte</div>
    </div>
    <div style="padding:26px 24px;font-size:14px;line-height:1.65;color:#27272a;">
      <p style="margin-top:0;">Bonjour,</p>
      <p>Nous avons reçu une demande de réinitialisation du mot de passe associé à votre compte <strong>ZAMBIA STORE</strong>.</p>
      <p style="margin:24px 0;">
        <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:0.04em;">Choisir un nouveau mot de passe</a>
      </p>
      <p style="font-size:12px;color:#71717a;">Ce lien est à usage unique et expire rapidement. Si vous n'avez pas demandé cette réinitialisation, ignorez simplement ce message.</p>
    </div>
    <div style="background:#fafafa;border-top:1px solid #f4f4f5;padding:16px 24px;font-size:11px;color:#71717a;">
      ZAMBIA STORE — Maison textile &amp; personnalisation · <a href="{{ .SiteURL }}" style="color:#71717a;">Accéder à la boutique</a>
    </div>
  </div>
</div>
```

---

## 3. Magic Link (Connexion par lien)

**Objet (Subject) :**
```
ZAMBIA STORE — Votre lien de connexion
```

**Corps HTML (Message Body) :**
```html
<div style="font-family:Inter,system-ui,-apple-system,sans-serif;background:#f6f3ee;padding:32px 16px;color:#0a0a0b;">
  <div style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e4e4e7;overflow:hidden;">
    <div style="background:#0a0a0b;padding:22px 24px;color:#ffffff;">
      <div style="font-size:16px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;">ZAMBIA STORE</div>
      <div style="font-size:12px;color:#d4d4d8;margin-top:4px;">Connexion sécurisée</div>
    </div>
    <div style="padding:26px 24px;font-size:14px;line-height:1.65;color:#27272a;">
      <p style="margin-top:0;">Bonjour,</p>
      <p>Cliquez sur le bouton ci-dessous pour vous connecter directement à votre espace client <strong>ZAMBIA STORE</strong> :</p>
      <p style="margin:24px 0;">
        <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:0.04em;">Me connecter</a>
      </p>
      <p style="font-size:12px;color:#71717a;">Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet e-mail.</p>
    </div>
    <div style="background:#fafafa;border-top:1px solid #f4f4f5;padding:16px 24px;font-size:11px;color:#71717a;">
      ZAMBIA STORE — Maison textile &amp; personnalisation · <a href="{{ .SiteURL }}" style="color:#71717a;">Accéder à la boutique</a>
    </div>
  </div>
</div>
```

---

## 4. Change Email Address (Changement d'adresse e-mail)

**Objet (Subject) :**
```
ZAMBIA STORE — Confirmez votre nouvelle adresse e-mail
```

**Corps HTML (Message Body) :**
```html
<div style="font-family:Inter,system-ui,-apple-system,sans-serif;background:#f6f3ee;padding:32px 16px;color:#0a0a0b;">
  <div style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e4e4e7;overflow:hidden;">
    <div style="background:#0a0a0b;padding:22px 24px;color:#ffffff;">
      <div style="font-size:16px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;">ZAMBIA STORE</div>
      <div style="font-size:12px;color:#d4d4d8;margin-top:4px;">Mise à jour de votre profil</div>
    </div>
    <div style="padding:26px 24px;font-size:14px;line-height:1.65;color:#27272a;">
      <p style="margin-top:0;">Bonjour,</p>
      <p>Confirmez le changement de votre adresse e-mail de <strong>{{ .Email }}</strong> vers <strong>{{ .NewEmail }}</strong> en cliquant ci-dessous :</p>
      <p style="margin:24px 0;">
        <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#0a0a0b;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:0.04em;">Confirmer ma nouvelle adresse</a>
      </p>
      <p style="font-size:12px;color:#71717a;">Si vous n'avez pas demandé ce changement, contactez notre support immédiatement.</p>
    </div>
    <div style="background:#fafafa;border-top:1px solid #f4f4f5;padding:16px 24px;font-size:11px;color:#71717a;">
      ZAMBIA STORE — Maison textile &amp; personnalisation · <a href="{{ .SiteURL }}" style="color:#71717a;">Accéder à la boutique</a>
    </div>
  </div>
</div>
```
