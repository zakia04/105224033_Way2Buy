import { ambilCuaca } from "@/lib/eksternal/cuaca";

export async function KartuCuaca() {
  const cuaca = await ambilCuaca();

  if (cuaca === null) {
    return (
      <p
        className="mt-4 rounded-md border border-amber-500 bg-amber-50 px-4 py-3 text-amber-900"
        role="status"
      >
        Data suhu kampus belum tersedia. Katalog tetap dapat digunakan.
      </p>
    );
  }

  return (
    <p>
      Suhu di sekitar kampus: {cuaca.suhuC} °C (data pukul{" "}
      {cuaca.waktu.slice(11, 16)} WIB, sumber Open-Meteo)
    </p>
  );
}
