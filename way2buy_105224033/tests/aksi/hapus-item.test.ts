import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ambilSesi: vi.fn(),
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
  revalidateTag: mocks.revalidateTag,
}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: mocks.ambilSesi,
}));

import { hapusItem } from "@/app/dasbor/actions";
import { ambilSesi } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import {
  A,
  B,
  ITEM_UJI_ID,
  bersihkanDataUji,
  buatDataUji,
} from "../data-uji";

const kasusHapus = [
  {
    skenario: "tanpa sesi",
    user: null,
    pesan: "Sesi masuk diperlukan untuk menghapus item.",
    sisa: 1,
  },
  {
    skenario: "IDOR dari pengguna B",
    user: B,
    pesan: "Item tidak ditemukan.",
    sisa: 1,
  },
  {
    skenario: "pemilik A",
    user: A,
    pesan: "Item berhasil dihapus.",
    sisa: 0,
  },
] as const;

beforeEach(async () => {
  vi.clearAllMocks();
  await buatDataUji();
});

afterEach(bersihkanDataUji);
afterAll(async () => {
  await prisma.$disconnect();
});

describe("Server Action hapusItem", () => {
  it.each(kasusHapus)(
    "$skenario menghasilkan jumlah item tersisa $sisa",
    async ({ user, pesan, sisa }) => {
      vi.mocked(ambilSesi).mockResolvedValue(
        user
          ? {
              user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.peran,
              },
            }
          : null,
      );
      const formData = new FormData();
      formData.set("id", ITEM_UJI_ID);

      const result = await hapusItem({}, formData);

      expect(result.error ?? result.success).toBe(pesan);
      expect(
        await prisma.product.count({ where: { id: ITEM_UJI_ID } }),
      ).toBe(sisa);
    },
  );
});
