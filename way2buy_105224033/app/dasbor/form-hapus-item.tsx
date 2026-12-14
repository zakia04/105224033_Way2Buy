"use client";

import { useActionState } from "react";
import { hapusItem } from "./actions";

export function FormHapusItem({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(hapusItem, {});

  return (
    <form action={formAction}>
      <input name="id" type="hidden" value={id} />
      <button className="btn-logout" disabled={pending} type="submit">
        {pending ? "Menghapus..." : "Hapus"}
      </button>
      {state.error && <p className="field-error" role="alert">{state.error}</p>}
      {state.success && <p className="form-success" role="status">{state.success}</p>}
    </form>
  );
}
