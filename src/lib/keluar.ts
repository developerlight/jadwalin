import { signOut } from "next-auth/react";

/**
 * Logout lalu buka halaman tujuan di alamat yang sedang dipakai browser.
 * Alamat dari server tidak dipakai karena di hosting isinya alamat internal (0.0.0.0:3000).
 */
export async function keluar(tujuan = "/login") {
  await signOut({ redirect: false });
  window.location.href = tujuan;
}
