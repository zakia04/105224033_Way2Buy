import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  findManyProducts: vi.fn(),
  countProducts: vi.fn(),
  findProduct: vi.fn(),
  findFirstProduct: vi.fn(),
  updateProduct: vi.fn(),
  countOrders: vi.fn(),
  findOrders: vi.fn(),
  findUsers: vi.fn(),
  ambilSesi: vi.fn(),
  buatItemMilik: vi.fn(),
  hapusItemMilik: vi.fn(),
  cariItem: vi.fn(),
  catatKejadian: vi.fn(),
  recordSecurityEvent: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidateTag: mocks.revalidateTag,
}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: mocks.ambilSesi,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
    product: {
      findMany: mocks.findManyProducts,
      count: mocks.countProducts,
      findUnique: mocks.findProduct,
      findFirst: mocks.findFirstProduct,
      updateMany: mocks.updateProduct,
    },
    order: {
      count: mocks.countOrders,
      findMany: mocks.findOrders,
    },
    user: {
      findMany: mocks.findUsers,
    },
  },
}));
vi.mock("@/lib/layanan/item", () => ({
  buatItemMilik: mocks.buatItemMilik,
  hapusItemMilik: mocks.hapusItemMilik,
  cariItem: mocks.cariItem,
}));
vi.mock("@/lib/audit", () => ({
  catatKejadian: mocks.catatKejadian,
}));
vi.mock("@/lib/security/logger", () => ({
  recordSecurityEvent: mocks.recordSecurityEvent,
}));

import {
  GET as getProducts,
  POST as createProduct,
} from "@/app/api/v1/products/route";
import {
  DELETE as deleteProduct,
  GET as getProduct,
  PATCH as updateProduct,
} from "@/app/api/v1/products/[id]/route";
import { GET as getProductOrders } from "@/app/api/v1/products/[id]/orders/route";
import { GET as searchItems } from "@/app/api/v1/items/route";
import {
  DELETE as deleteItem,
  PATCH as updateItem,
} from "@/app/api/v1/items/[id]/route";
import { GET as getUsers } from "@/app/api/v1/pengguna/route";

const productId = "P9001";
const payloadProduk = {
  id: productId,
  name: "Produk Uji",
  category: "Makanan",
  origin: "Bandung",
  price: 1000,
  rating: 4.5,
  illustration: "🍊",
  description: "Produk sintetis untuk pengujian.",
};
const produkLengkap = {
  ...payloadProduk,
  tersedia: true,
  pemilikId: "u-admin",
  createdAt: new Date("2026-12-25T10:00:00.000Z"),
  updatedAt: new Date("2026-12-25T10:00:00.000Z"),
};
const context = {
  params: Promise.resolve({ id: productId }),
};
const sesiAdmin = {
  user: {
    id: "u-admin",
    name: "Admin Uji",
    email: "admin@contoh.test",
    role: "ADMIN",
  },
};
const errorInternal = new Error("secret database query and connection details");

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.ambilSesi.mockResolvedValue(sesiAdmin);
  mocks.transaction.mockResolvedValue([[], 0]);
  mocks.findManyProducts.mockResolvedValue([]);
  mocks.countProducts.mockResolvedValue(0);
  mocks.findProduct.mockResolvedValue({
    id: productId,
    pemilikId: "u-admin",
  });
  mocks.findFirstProduct.mockResolvedValue(produkLengkap);
  mocks.updateProduct.mockResolvedValue({ count: 1 });
  mocks.countOrders.mockResolvedValue(0);
  mocks.findOrders.mockResolvedValue([]);
  mocks.findUsers.mockResolvedValue([]);
  mocks.buatItemMilik.mockResolvedValue(produkLengkap);
  mocks.hapusItemMilik.mockResolvedValue({ count: 1 });
  mocks.cariItem.mockResolvedValue([]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function expectProblemInternal(response: Response) {
  expect(response.status).toBe(500);
  expect(response.headers.get("content-type")).toContain(
    "application/problem+json",
  );
  const body = await response.json();
  expect(body).toEqual({
    type: "about:blank",
    title: "Internal Server Error",
    status: 500,
    detail: "Terjadi kesalahan internal.",
  });
  expect(JSON.stringify(body)).not.toContain("secret database");
  expect(console.error).toHaveBeenCalled();
}

describe("Problem Details untuk error internal Route Handler v1", () => {
  it("menangani kegagalan daftar produk dengan 500 generik", async () => {
    mocks.transaction.mockRejectedValue(errorInternal);

    const response = await getProducts(
      new NextRequest("http://localhost/api/v1/products"),
    );

    await expectProblemInternal(response);
  });

  it("menangani kegagalan pembuatan produk dengan 500 generik", async () => {
    mocks.buatItemMilik.mockRejectedValue(errorInternal);

    const response = await createProduct(
      new Request("http://localhost/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadProduk),
      }),
    );

    await expectProblemInternal(response);
  });

  it("menangani kegagalan detail produk dengan 500 generik", async () => {
    mocks.findProduct.mockRejectedValue(errorInternal);

    const response = await getProduct(
      new Request(`http://localhost/api/v1/products/${productId}`),
      context,
    );

    await expectProblemInternal(response);
  });

  it("menangani kegagalan perubahan produk dengan 500 generik", async () => {
    mocks.updateProduct.mockRejectedValue(errorInternal);

    const response = await updateProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "Deskripsi baru." }),
      }),
      context,
    );

    await expectProblemInternal(response);
  });

  it("menangani kegagalan penghapusan produk dengan 500 generik", async () => {
    mocks.findFirstProduct.mockRejectedValue(errorInternal);

    const response = await deleteProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "DELETE",
      }),
      context,
    );

    await expectProblemInternal(response);
  });

  it("menangani kegagalan pemuatan pesanan dengan 500 generik", async () => {
    mocks.findProduct.mockRejectedValue(errorInternal);

    const response = await getProductOrders(
      new Request(
        `http://localhost/api/v1/products/${productId}/orders`,
      ),
      context,
    );

    await expectProblemInternal(response);
  });

  it("menangani kegagalan pencarian item dengan 500 generik", async () => {
    mocks.cariItem.mockRejectedValue(errorInternal);

    const response = await searchItems(
      new Request("http://localhost/api/v1/items?q=produk"),
    );

    await expectProblemInternal(response);
  });

  it("menangani kegagalan perubahan item dengan 500 generik", async () => {
    mocks.updateProduct.mockRejectedValue(errorInternal);

    const response = await updateItem(
      new Request(`http://localhost/api/v1/items/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "Deskripsi baru." }),
      }),
      context,
    );

    await expectProblemInternal(response);
  });

  it("menangani kegagalan penghapusan item dengan 500 generik", async () => {
    mocks.hapusItemMilik.mockRejectedValue(errorInternal);

    const response = await deleteItem(
      new Request(`http://localhost/api/v1/items/${productId}`, {
        method: "DELETE",
      }),
      context,
    );

    await expectProblemInternal(response);
  });

  it("menangani kegagalan daftar pengguna dengan 500 generik", async () => {
    mocks.findUsers.mockRejectedValue(errorInternal);

    const response = await getUsers();

    await expectProblemInternal(response);
  });

  it("mempertahankan DTO produk dan item tanpa pemilik internal", async () => {
    const created = await createProduct(
      new Request("http://localhost/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadProduk),
      }),
    );
    const createdBody = await created.json();

    expect(created.status).toBe(201);
    expect(created.headers.get("content-type")).toContain("application/json");
    expect(created.headers.get("location")).toBe(
      `/api/v1/products/${productId}`,
    );
    expect(createdBody).toMatchObject(payloadProduk);
    expect(createdBody).not.toHaveProperty("pemilikId");
    expect(createdBody).not.toHaveProperty("tersedia");

    mocks.findFirstProduct.mockResolvedValue({
      ...produkLengkap,
      description: "Deskripsi produk diperbarui.",
    });
    const updatedProduct = await updateProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "Deskripsi produk diperbarui." }),
      }),
      context,
    );
    const updatedProductBody = await updatedProduct.json();

    expect(updatedProduct.status).toBe(200);
    expect(updatedProductBody).toHaveProperty(
      "description",
      "Deskripsi produk diperbarui.",
    );
    expect(updatedProductBody).not.toHaveProperty("pemilikId");
    expect(updatedProductBody).not.toHaveProperty("tersedia");

    mocks.findFirstProduct.mockResolvedValue(produkLengkap);
    const updated = await updateItem(
      new Request(`http://localhost/api/v1/items/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "Deskripsi baru." }),
      }),
      context,
    );
    const updatedBody = await updated.json();

    expect(updated.status).toBe(200);
    expect(updatedBody).toEqual({
      id: productId,
      name: produkLengkap.name,
      description: produkLengkap.description,
      tersedia: true,
    });
    expect(updatedBody).not.toHaveProperty("pemilikId");
  });
});

describe("Kontrak sukses dan validasi Route Handler v1", () => {
  it("POST produk menolak request tanpa sesi dengan Problem Details 401", async () => {
    mocks.ambilSesi.mockResolvedValue(null);

    const response = await createProduct(
      new Request("http://localhost/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadProduk),
      }),
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.buatItemMilik).not.toHaveBeenCalled();
  });

  it("GET produk mengembalikan DTO dan metadata paginasi yang didokumentasikan", async () => {
    mocks.findManyProducts.mockResolvedValue([produkLengkap]);
    mocks.countProducts.mockResolvedValue(1);
    mocks.transaction.mockResolvedValue([[produkLengkap], 1]);

    const response = await getProducts(
      new NextRequest(
        "http://localhost/api/v1/products?halaman=2&batas=1&category=Makanan",
      ),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toEqual({
      data: [
        {
          ...payloadProduk,
          createdAt: produkLengkap.createdAt.toISOString(),
          updatedAt: produkLengkap.updatedAt.toISOString(),
        },
      ],
      meta: { halaman: 2, batas: 1, total: 1 },
    });
    expect(mocks.findManyProducts).toHaveBeenCalledWith({
      where: { category: "Makanan" },
      orderBy: { id: "asc" },
      skip: 1,
      take: 1,
      select: expect.objectContaining({
        id: true,
        createdAt: true,
        updatedAt: true,
      }),
    });
  });

  it("GET produk menolak batas paginasi di atas 50 dengan Problem Details 400", async () => {
    const response = await getProducts(
      new NextRequest("http://localhost/api/v1/products?batas=51"),
    );

    expect(response.status).toBe(400);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("POST produk menolak body valid secara JSON tetapi invalid secara Zod", async () => {
    const response = await createProduct(
      new Request("http://localhost/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      }),
    );

    expect(response.status).toBe(422);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.buatItemMilik).not.toHaveBeenCalled();
  });

  it("GET produk detail mengembalikan DTO tanpa field internal", async () => {
    mocks.findProduct.mockResolvedValue(produkLengkap);

    const response = await getProduct(
      new Request(`http://localhost/api/v1/products/${productId}`),
      context,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    const body = await response.json();
    expect(body).toEqual({
      ...payloadProduk,
      createdAt: produkLengkap.createdAt.toISOString(),
      updatedAt: produkLengkap.updatedAt.toISOString(),
    });
    expect(body).not.toHaveProperty("pemilikId");
    expect(body).not.toHaveProperty("tersedia");
  });

  it("GET produk detail memetakan ID invalid ke 400 dan resource hilang ke 404", async () => {
    const invalidId = await getProduct(
      new Request("http://localhost/api/v1/products/bad"),
      { params: Promise.resolve({ id: "bad" }) },
    );
    mocks.findProduct.mockResolvedValue(null);
    const missing = await getProduct(
      new Request("http://localhost/api/v1/products/P9999"),
      { params: Promise.resolve({ id: "P9999" }) },
    );

    expect(invalidId.status).toBe(400);
    expect(invalidId.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(missing.status).toBe(404);
    expect(missing.headers.get("content-type")).toContain(
      "application/problem+json",
    );
  });

  it("PATCH produk menolak body tanpa field yang valid dengan 422", async () => {
    const response = await updateProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      }),
      context,
    );

    expect(response.status).toBe(422);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.updateProduct).not.toHaveBeenCalled();
  });

  it("PATCH produk menyembunyikan resource di luar kepemilikan dengan 404", async () => {
    mocks.ambilSesi.mockResolvedValue({
      user: {
        id: "u-budi",
        name: "Budi",
        email: "budi@contoh.test",
        role: "PENGGUNA",
      },
    });
    mocks.updateProduct.mockResolvedValue({ count: 0 });

    const response = await updateProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "Tidak boleh diubah." }),
      }),
      context,
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.updateProduct).toHaveBeenCalledWith({
      where: { id: productId, pemilikId: "u-budi" },
      data: { description: "Tidak boleh diubah." },
    });
  });

  it("PATCH produk mengizinkan pemilik dengan filter pemilik pada mutasi", async () => {
    mocks.ambilSesi.mockResolvedValue({
      user: {
        id: "u-budi",
        name: "Budi",
        email: "budi@contoh.test",
        role: "PENGGUNA",
      },
    });
    mocks.findFirstProduct.mockResolvedValue({
      ...produkLengkap,
      pemilikId: "u-budi",
    });

    const response = await updateProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "Deskripsi milik Budi." }),
      }),
      context,
    );

    expect(response.status).toBe(200);
    expect(mocks.updateProduct).toHaveBeenCalledWith({
      where: { id: productId, pemilikId: "u-budi" },
      data: { description: "Deskripsi milik Budi." },
    });
  });

  it("DELETE produk menyembunyikan resource di luar kepemilikan dengan 404", async () => {
    mocks.ambilSesi.mockResolvedValue({
      user: {
        id: "u-budi",
        name: "Budi",
        email: "budi@contoh.test",
        role: "PENGGUNA",
      },
    });
    mocks.findFirstProduct.mockResolvedValue(null);

    const response = await deleteProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "DELETE",
      }),
      context,
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.findFirstProduct).toHaveBeenCalledWith({
      where: { id: productId, pemilikId: "u-budi" },
      select: { id: true },
    });
    expect(mocks.hapusItemMilik).not.toHaveBeenCalled();
  });

  it("DELETE produk mengizinkan pemilik dan meneruskan principal pemilik ke layanan", async () => {
    mocks.ambilSesi.mockResolvedValue({
      user: {
        id: "u-budi",
        name: "Budi",
        email: "budi@contoh.test",
        role: "PENGGUNA",
      },
    });
    mocks.findFirstProduct.mockResolvedValue({
      ...produkLengkap,
      pemilikId: "u-budi",
    });

    const response = await deleteProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "DELETE",
      }),
      context,
    );

    expect(response.status).toBe(204);
    expect(mocks.hapusItemMilik).toHaveBeenCalledWith(
      { id: "u-budi", peran: "PENGGUNA" },
      productId,
    );
  });

  it("PATCH dan DELETE produk menolak request tanpa sesi sebelum akses Prisma", async () => {
    mocks.ambilSesi.mockResolvedValue(null);
    const patchResponse = await updateProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "Deskripsi baru." }),
      }),
      context,
    );
    const deleteResponse = await deleteProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "DELETE",
      }),
      context,
    );

    expect(patchResponse.status).toBe(401);
    expect(patchResponse.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(deleteResponse.status).toBe(401);
    expect(deleteResponse.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.updateProduct).not.toHaveBeenCalled();
    expect(mocks.findFirstProduct).not.toHaveBeenCalled();
  });

  it("DELETE produk berhasil dengan 204 tanpa body", async () => {
    const response = await deleteProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "DELETE",
      }),
      context,
    );

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(mocks.hapusItemMilik).toHaveBeenCalledWith(
      { id: "u-admin", peran: "ADMIN" },
      productId,
    );
  });

  it("DELETE produk mengembalikan Problem Details 409 jika ada pesanan", async () => {
    mocks.countOrders.mockResolvedValue(1);

    const response = await deleteProduct(
      new Request(`http://localhost/api/v1/products/${productId}`, {
        method: "DELETE",
      }),
      context,
    );

    expect(response.status).toBe(409);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.hapusItemMilik).not.toHaveBeenCalled();
  });

  it("GET pengguna mengembalikan DTO terbatas hanya untuk admin", async () => {
    mocks.findUsers.mockResolvedValue([
      {
        id: "u-admin",
        name: "Admin",
        email: "admin@contoh.test",
        role: "ADMIN",
        password: "jangan-kirim",
        sessionToken: "jangan-kirim",
      },
    ]);

    const response = await getUsers();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toEqual([
      {
        id: "u-admin",
        name: "Admin",
        email: "admin@contoh.test",
        role: "ADMIN",
      },
    ]);
    expect(mocks.findUsers).toHaveBeenCalledWith({
      select: { id: true, name: true, email: true, role: true },
      orderBy: { createdAt: "asc" },
    });
  });

  it("GET pengguna membedakan tanpa sesi 401 dan role non-admin 403", async () => {
    mocks.ambilSesi.mockResolvedValueOnce(null);
    const noSession = await getUsers();

    mocks.ambilSesi.mockResolvedValueOnce({
      user: {
        ...sesiAdmin.user,
        id: "u-pengguna",
        role: "PENGGUNA",
      },
    });
    const forbidden = await getUsers();

    expect(noSession.status).toBe(401);
    expect(noSession.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(forbidden.status).toBe(403);
    expect(forbidden.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.findUsers).not.toHaveBeenCalled();
  });
});
