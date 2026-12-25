import { z } from "zod";
import { cariItem } from "@/lib/layanan/item";

const skemaKueri = z.string().trim().max(50);

export async function GET(request: Request) {
  const q = skemaKueri.safeParse(
    new URL(request.url).searchParams.get("q") ?? "",
  );
  if (!q.success) {
    return Response.json(
      { error: "Parameter q maksimal 50 karakter." },
      { status: 422 },
    );
  }

  return Response.json(await cariItem(q.data));
}
