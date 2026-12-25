export function catatKejadian(
  kejadian: "akses_ditolak",
  detail: { userId: string; itemId: string; rute: string },
) {
  console.warn(
    JSON.stringify({
      kejadian,
      ...detail,
      waktu: new Date().toISOString(),
    }),
  );
}
