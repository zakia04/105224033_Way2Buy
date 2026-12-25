import { z } from "zod";
import { skemaIdProduk } from "@/lib/schema/product.schema";

export function problem(
  status: number,
  title: string,
  extra: Record<string, unknown> = {},
) {
  return Response.json(
    { ...extra, type: "about:blank", title, status },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}

export function galatInternal(rute: string, error: unknown) {
  console.error(`Gagal memproses ${rute}:`, error);
  return problem(500, "Internal Server Error", {
    detail: "Terjadi kesalahan internal.",
  });
}

export function galatValidasi(error: z.ZodError) {
  const { formErrors, fieldErrors } = z.flattenError(error);
  return problem(422, "Unprocessable Content", {
    detail: formErrors[0] ?? "Data tidak lolos validasi.",
    errors: fieldErrors,
  });
}

export async function bacaJson(request: Request) {
  try {
    return { ok: true as const, data: (await request.json()) as unknown };
  } catch {
    const res = problem(400, "Bad Request", {
      detail: "Body harus JSON yang valid.",
    });
    return { ok: false as const, res };
  }
}

export async function bacaId(params: Promise<{ id: string }>) {
  const hasil = skemaIdProduk.safeParse((await params).id);
  return hasil.success ? hasil.data : null;
}