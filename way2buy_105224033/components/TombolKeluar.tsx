import { keluar } from "@/app/(auth)/actions";

export function TombolKeluar() {
  return (
    <form action={keluar}>
      <button className="btn-logout" type="submit">
        Keluar
      </button>
    </form>
  );
}
