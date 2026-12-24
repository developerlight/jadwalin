import service from "./service.mjs";

/**
 * Klien Prisma ORM 8 dari deklarasi service. Dipanggil di dalam handler
 * halaman, route, atau server action — bukan di lingkup modul. Hasil
 * `service.load()` di-cache, jadi memanggil ini per permintaan aman.
 */
export function db() {
  return service.load().db.client;
}
