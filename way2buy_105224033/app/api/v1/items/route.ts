import { z } from "zod";
import { galatInternal, problem } from "@/lib/api/problem";
import { cariItem } from "@/lib/layanan/item";

const skemaKueri = z.string().trim().max(50);

export async function GET(request: Request) {
  const q = skemaKueri.safeParse(
    new URL(request.url).searchParams.get("q") ?? "",
  );
  if (!q.success) {
    return problem(400, "Bad Request", {
      detail: "Parameter q maksimal 50 karakter.",
    });
  }

  try {
    return Response.json(await cariItem(q.data));
  } catch (error) {
    return galatInternal("GET /api/v1/items", error);
  }
}
