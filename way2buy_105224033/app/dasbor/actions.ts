"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { ambilSesi } from "@/lib/dal";
import { boleh, type Pengguna } from "@/lib/otorisasi";
import {
  skemaIdProduk,
  skemaProdukDasar,
} from "@/lib/schema/product.schema";
import {
  buatItemMilik,
  hapusItemMilik,
} from "@/lib/layanan/item";

const SkemaBuatItem = skemaProdukDasar.extend({
  id: skemaIdProduk,
});

type HasilAksiItem = {
  error?: string;
  success?: string;
};

function penggunaDariSesi(sesi: NonNullable<Awaited<ReturnType<typeof ambilSesi>>>): Pengguna {
  return {
    id: sesi.user.id,
    peran: sesi.user.role,
  };
}

export async function buatItem(
  _previousState: HasilAksiItem,
  formData: FormData,
): Promise<HasilAksiItem> {
  const sesi = await ambilSesi();
  if (!sesi) {
    return { error: "Sesi masuk diperlukan untuk membuat item." };
  }

  const p = penggunaDariSesi(sesi);
  if (!boleh(p, "item:buat")) {
    return { error: "Kamu tidak memiliki izin untuk membuat item." };
  }

  const nilaiForm = {
    id: formData.get("id"),
    name: formData.get("name"),
    category: formData.get("category"),
    origin: formData.get("origin"),
    price: formData.get("price"),
    rating: formData.get("rating"),
    illustration: formData.get("illustration"),
    description: formData.get("description"),
  };
  const parsed = SkemaBuatItem.safeParse({
    ...nilaiForm,
    price: Number(nilaiForm.price),
    rating:
      nilaiForm.rating === undefined || nilaiForm.rating === ""
        ? undefined
        : Number(nilaiForm.rating),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Data item tidak valid.",
    };
  }

  await buatItemMilik(p, parsed.data);
  revalidateTag("produk", "max");
  revalidatePath("/dasbor");

  return { success: "Item berhasil dibuat." };
}

export async function hapusItem(
  _previousState: HasilAksiItem,
  formData: FormData,
): Promise<HasilAksiItem> {
  const sesi = await ambilSesi();
  if (!sesi) {
    return { error: "Sesi masuk diperlukan untuk menghapus item." };
  }

  const parsedId = skemaIdProduk.safeParse(formData.get("id"));
  if (!parsedId.success) {
    return { error: "ID item tidak valid." };
  }

  const hasil = await hapusItemMilik(penggunaDariSesi(sesi), parsedId.data);
  if (hasil.count === 0) {
    return { error: "Item tidak ditemukan." };
  }

  revalidateTag("produk", "max");
  revalidatePath("/dasbor");
  return { success: "Item berhasil dihapus." };
}
