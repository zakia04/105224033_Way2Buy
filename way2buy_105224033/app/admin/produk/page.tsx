import { ProductAdmin } from "@/components/features/admin/ProductAdmin";
import { redirect } from "next/navigation";
import { sesiWajib } from "@/lib/dal";
import { boleh } from "@/lib/otorisasi";

export const instant = false;

export default async function ProductAdminPage() {
  const pengguna = await sesiWajib();
  if (!boleh(pengguna, "item:kelola-semua")) {
    redirect("/dasbor");
  }

  return <ProductAdmin />;
}
