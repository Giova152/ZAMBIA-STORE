"use client";

import React, { useState } from "react";
import type { StaffRole } from "@/types/store";
import { ShieldCheck, Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";

interface AdminLoginProps {
  onLogin: (user: {
    id: string;
    email: string;
    fullName: string;
    role: StaffRole;
  }) => void;
}

export function AdminLogin({ onLogin }: AdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
      <div className="card-surface mx-auto p-8 sm:p-10">
        <div className="mb-8 text-center">
          <ShieldCheck className="mx-auto mb-3 h-11 w-11 text-zinc-950" />
          <h1 className="font-display text-2xl font-bold uppercase text-zinc-950">
            Back-office ZAMBIA STORE
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500">
            Accès strictement réservé à l&apos;administration.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-zinc-800"
            >
              <Mail className="h-3.5 w-3.5 text-zinc-500" />
              Adresse e-mail
            </label>
            <input
              id="admin-email"
              required
              autoComplete="username"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field w-full"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-zinc-800"
            >
              <Lock className="h-3.5 w-3.5 text-zinc-500" />
              Mot de passe
            </label>
            <div className="relative">
              <input
                id="admin-password"
                required
                autoComplete="current-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field w-full pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center justify-center px-3.5 text-zinc-500 transition hover:text-zinc-900"
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary flex w-full items-center justify-center gap-2 py-3 uppercase tracking-wider"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Vérification…
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                Se connecter
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
