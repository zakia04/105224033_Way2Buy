import { revalidateTag } from "next/cache";
import { ambilSesi } from "@/lib/dal";
import { bacaId, problem } from "@/lib/api/problem";
import { hapusItemMilik } from "@/lib/layanan/item";
import type { Pengguna } from "@/lib/otorisasi";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const sesi = await ambilSesi();
  if (!sesi) {
    return problem(401, "Unauthorized", {
      detail: "Sesi masuk diperlukan.",
    });
  }

  const id = await bacaId(params);
  if (!id) {
    return problem(400, "Bad Request", {
      detail: "ID item tidak valid.",
    });
  }

  const p: Pengguna = {
    id: sesi.user.id,
    peran: sesi.user.role,
  };
  const hasil = await hapusItemMilik(p, id);

  if (hasil.count === 0) {
    return problem(404, "Not Found", {
      detail: "Item tidak ditemukan.",
    });
  }

  revalidateTag("produk", "max");
  return new Response(null, { status: 204 });
}
