"use client";

import React, { useState } from "react";
import { ShieldCheck, Mail, Lock, ArrowRight } from "lucide-react";

interface AdminLoginProps {
  onLogin: (user: {
    id: string;
    email: string;
    fullName: string;
    role: "admin" | "content_manager";
  }) => void;
}

export function AdminLogin({ onLogin }: AdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Identifiants incorrects.");
        return;
      }
      onLogin(json.user);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="card-surface p-8 sm:p-10 mx-auto">
        <div className="text-center mb-8">
          <ShieldCheck className="mx-auto h-12 w-12 text-emeraldBrand-700 mb-3" />
          <h1 className="font-display text-2xl font-bold uppercase text-zinc-950">
            Back-office ZAMBIA STORE
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500">
            Accès strictement réservé à l'équipe d'administration.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-zinc-800 mb-1 flex items-center gap-1.5">
              <Mail className="h-4 w-4 text-zinc-500" />
              Adresse e-mail
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@zambia-store.com"
              className="input-field w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-800 mb-1 flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-zinc-500" />
              Mot de passe
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="input-field w-full"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full py-3 uppercase tracking-wider flex items-center justify-center gap-2"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <ArrowRight className="h-4 w-4 animate-spin" />
                Vérification…
              </span>
            ) : (
              <>
                <ArrowRight className="h-4 w-4" />
                Se connecter
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-zinc-100 text-center">
          <p className="text-xs text-zinc-500">
            Identifiants par défaut :{" "}
            <br />
            <span className="font-mono text-[10px] text-zinc-400">
              admin@zambia-store.com / ZambiaAdmin2026!
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
