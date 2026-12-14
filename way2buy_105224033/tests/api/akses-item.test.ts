import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ambilSesi: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidateTag: mocks.revalidateTag,
}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: mocks.ambilSesi,
}));

import { DELETE } from "@/app/api/v1/items/[id]/route";
import { GET as GETPengguna } from "@/app/api/v1/pengguna/route";
import { ambilSesi } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import {
  A,
  ADMIN,
  B,
  ITEM_UJI_ID,
  bersihkanDataUji,
  buatDataUji,
} from "../data-uji";

const sesiUntuk = (user: typeof A) => ({
  user: {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.peran,
  },
});

const deleteCases = [
  { skenario: "tanpa sesi", user: null, status: 401, sisa: 1 },
  { skenario: "IDOR dari pengguna B", user: B, status: 404, sisa: 1 },
  { skenario: "pemilik A", user: A, status: 204, sisa: 0 },
  { skenario: "ADMIN", user: ADMIN, status: 204, sisa: 0 },
] as const;

const userListCases = [
  { skenario: "tanpa sesi", user: null, status: 401 },
  { skenario: "PENGGUNA A", user: A, status: 403 },
  { skenario: "ADMIN", user: ADMIN, status: 200 },
] as const;

beforeEach(async () => {
  vi.clearAllMocks();
  await buatDataUji();
});

afterEach(bersihkanDataUji);
afterAll(async () => {
  await prisma.$disconnect();
});

describe("DELETE /api/v1/items/[id]", () => {
  it.each(deleteCases)(
    "$skenario menghasilkan $status dan menyisakan $sisa item",
    async ({ user, status, sisa }) => {
      vi.mocked(ambilSesi).mockResolvedValue(user ? sesiUntuk(user) : null);

      const response = await DELETE(
        new Request(`http://localhost/api/v1/items/${ITEM_UJI_ID}`, {
          method: "DELETE",
        }),
        { params: Promise.resolve({ id: ITEM_UJI_ID }) },
      );

      expect(response.status).toBe(status);
      expect(
        await prisma.product.count({ where: { id: ITEM_UJI_ID } }),
      ).toBe(sisa);
    },
  );
});

describe("GET /api/v1/pengguna", () => {
  it.each(userListCases)(
    "$skenario menghasilkan HTTP $status",
    async ({ user, status }) => {
      vi.mocked(ambilSesi).mockResolvedValue(user ? sesiUntuk(user) : null);

      const response = await GETPengguna();

      expect(response.status).toBe(status);
      if (status === 200) {
        const users = await response.json();
        const resultA = users.find((user: { id: string }) => user.id === A.id);
        expect(resultA).toEqual({
          id: A.id,
          name: A.name,
          email: A.email,
          role: A.peran,
        });
      }
    },
  );
});
