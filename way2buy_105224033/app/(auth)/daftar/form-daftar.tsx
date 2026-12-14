"use client";

import Link from "next/link";
import { useActionState } from "react";
import { daftar } from "../actions";

export function FormDaftar() {
  const [state, formAction, pending] = useActionState(daftar, {});

  return (
    <form action={formAction} className="auth-form">
      <div className="field">
        <label htmlFor="name">Nama lengkap</label>
        <input
          autoComplete="name"
          id="name"
          maxLength={100}
          minLength={2}
          name="name"
          required
        />
      </div>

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
          autoComplete="new-password"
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
        {pending ? "Membuat akun..." : "Buat akun"}
      </button>

      <p className="auth-switch">
        Sudah punya akun? <Link href="/masuk">Masuk</Link>
      </p>
    </form>
  );
}
