import { problem } from "@/lib/api/problem";
import { ambilCuaca } from "@/lib/eksternal/cuaca";

export async function GET() {
  const cuaca = await ambilCuaca();
  if (cuaca === null) {
    return problem(503, "Service Unavailable", {
      detail:
        "Layanan cuaca belum dapat dihubungi. Coba lagi beberapa saat.",
    });
  }

  return Response.json(cuaca, {
    headers: { "Cache-Control": "no-store" },
  });
}
