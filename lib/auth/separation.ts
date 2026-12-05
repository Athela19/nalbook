import "server-only";
import { AuthError } from "@/lib/auth/errors";

/**
 * Maker dan checker tidak boleh orang yang sama. Dipanggil oleh modul approval
 * (SPT, kalkulasi pajak, rekonsiliasi) sebelum menyimpan keputusan.
 */
export function assertSeparatedApproval(
  makerId: string | null | undefined,
  checkerId: string,
) {
  if (makerId && makerId === checkerId) {
    throw new AuthError(
      "SEPARATION_OF_DUTIES",
      "Penyusun dan penyetuju tidak boleh pengguna yang sama.",
      422,
    );
  }
}
