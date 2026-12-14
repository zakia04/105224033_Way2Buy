"use client";

import { useActionState } from "react";
import { buatItem } from "./actions";

const kategori = ["Makanan", "Oleh-oleh", "Minuman", "Fashion"] as const;

export function FormBuatItem() {
  const [state, formAction, pending] = useActionState(buatItem, {});

  return (
    <form action={formAction} className="auth-form">
      <div className="field">
        <label htmlFor="item-id">ID item</label>
        <input
          id="item-id"
          maxLength={10}
          name="id"
          placeholder="P007"
          pattern="P[0-9]{3,}"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="item-name">Nama</label>
        <input id="item-name" maxLength={80} minLength={3} name="name" required />
      </div>
      <div className="field">
        <label htmlFor="item-category">Kategori</label>
        <select id="item-category" name="category" required>
          <option value="">Pilih kategori</option>
          {kategori.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="item-origin">Asal</label>
        <input id="item-origin" maxLength={80} minLength={2} name="origin" required />
      </div>
      <div className="field">
        <label htmlFor="item-price">Harga</label>
        <input id="item-price" min="1" name="price" required type="number" />
      </div>
      <div className="field">
        <label htmlFor="item-rating">Rating</label>
        <input
          defaultValue="5"
          id="item-rating"
          max="5"
          min="0"
          name="rating"
          step="0.1"
          type="number"
        />
      </div>
      <div className="field">
        <label htmlFor="item-illustration">Ilustrasi</label>
        <input
          defaultValue="🛍️"
          id="item-illustration"
          maxLength={10}
          name="illustration"
        />
      </div>
      <div className="field">
        <label htmlFor="item-description">Deskripsi</label>
        <textarea
          id="item-description"
          maxLength={500}
          minLength={5}
          name="description"
          required
          rows={3}
        />
      </div>

      {state.error && (
        <p className="form-summary" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="form-success" role="status">
          {state.success}
        </p>
      )}
      <button className="button form-submit" disabled={pending} type="submit">
        {pending ? "Menyimpan..." : "Tambah item"}
      </button>
    </form>
  );
}
