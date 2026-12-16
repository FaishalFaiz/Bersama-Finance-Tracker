import { formatRupiah } from "@/lib/utils/format";

/**
 * Dompet adalah pembagian dari saldo utama, bukan angka yang berdiri sendiri.
 *
 *   saldo utama  = pemasukan − pengeluaran (semua transaksi `confirmed`)
 *   total dompet = jumlah saldo seluruh dompet
 *   belum dialokasikan = saldo utama − total dompet  (tidak boleh negatif)
 *
 * Aturannya: total dompet tidak boleh melebihi saldo utama, sehingga satu
 * rupiah tidak pernah dihitung di dua dompet sekaligus.
 */

export interface AllocationState {
  /** Saldo utama dari transaksi. */
  saldo: number;
  /** Jumlah saldo semua dompet. */
  allocated: number;
  /** Sisa saldo yang belum dibagi ke dompet mana pun. */
  unallocated: number;
  /** True saat data lama membuat total dompet > saldo. */
  overAllocated: boolean;
}

export function buildAllocationState(saldo: number, allocated: number): AllocationState {
  const unallocated = saldo - allocated;
  return {
    saldo,
    allocated,
    unallocated,
    overAllocated: unallocated < 0,
  };
}

/** Sisa yang masih boleh dialokasikan ke dompet. */
export function maxAllocatable(saldo: number, allocatedByOthers: number): number {
  return Math.max(0, saldo - allocatedByOthers);
}

export interface AllocationCheck {
  ok: boolean;
  available: number;
  message?: string;
}

/** Validasi alokasi dompet terhadap saldo utama. */
export function checkWalletAllocation(input: {
  saldo: number;
  /** Total saldo dompet lain (tanpa dompet yang sedang diubah). */
  allocatedByOthers: number;
  /** Saldo dompet yang diminta. */
  requested: number;
}): AllocationCheck {
  const available = input.saldo - input.allocatedByOthers;
  if (input.requested <= available) {
    return { ok: true, available };
  }

  if (available <= 0) {
    return {
      ok: false,
      available: 0,
      message: `Saldo utama ${formatRupiah(input.saldo)} sudah habis dibagi ke dompet lain. Kurangi saldo dompet lain atau catat pemasukan dulu.`,
    };
  }

  return {
    ok: false,
    available,
    message: `Saldo dompet melebihi saldo yang belum dialokasikan. Maksimal ${formatRupiah(available)} dari total saldo ${formatRupiah(input.saldo)}.`,
  };
}
