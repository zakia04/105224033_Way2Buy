import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sesiWajib: vi.fn(),
}));

vi.mock("@/lib/dal", () => ({
  sesiWajib: mocks.sesiWajib,
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));
vi.mock("@/components/features/admin/ProductAdmin", () => ({
  ProductAdmin: () => null,
}));

import ProductAdminPage from "@/app/admin/produk/page";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /admin/produk access", () => {
  it("redirects PENGGUNA away from the admin page", async () => {
    mocks.sesiWajib.mockResolvedValue({
      id: "user-synthetic",
      peran: "PENGGUNA",
    });

    await expect(ProductAdminPage()).rejects.toThrow("REDIRECT:/dasbor");
  });

  it("renders the admin page for an authorized ADMIN session", async () => {
    mocks.sesiWajib.mockResolvedValue({
      id: "admin-synthetic",
      peran: "ADMIN",
    });

    await expect(ProductAdminPage()).resolves.toBeDefined();
  });

  it("does not render when the required session is absent or invalid", async () => {
    mocks.sesiWajib.mockRejectedValue(new Error("REDIRECT:/masuk"));

    await expect(ProductAdminPage()).rejects.toThrow("REDIRECT:/masuk");
  });
});
