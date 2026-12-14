"use client";

import Link from "next/link";
import { useActionState } from "react";
import { masuk } from "../actions";

export function FormMasuk() {
  const [state, formAction, pending] = useActionState(masuk, {});

  return (
    <form action={formAction} className="auth-form">
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          autoComplete="email"
          id="email"
          name="email"
          required
          type="email"
        />
      </div>

      <div className="field">
        <label htmlFor="password">Kata sandi</label>
        <input
          autoComplete="current-password"
          id="password"
          maxLength={128}
          minLength={8}
          name="password"
          required
          type="password"
        />
      </div>

      {state.error && (
        <p className="form-summary" role="alert">
          {state.error}
        </p>
      )}

      <button className="button form-submit" disabled={pending} type="submit">
        {pending ? "Memproses..." : "Masuk"}
      </button>

      <p className="auth-switch">
        Belum punya akun? <Link href="/daftar">Daftar</Link>
      </p>
    </form>
  );
}
