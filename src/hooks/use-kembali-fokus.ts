import { useRef } from "react";

interface Penangan {
  onOpenAutoFocus?: (e: Event) => void;
  onCloseAutoFocus?: (e: Event) => void;
}

/**
 * Mengembalikan fokus ke elemen yang membuka dialog.
 * Radix hanya melakukannya bila dialog dibuka lewat Trigger, sedangkan di sini banyak yang dibuka dari state.
 */
export function useKembaliFokus({ onOpenAutoFocus, onCloseAutoFocus }: Penangan): Required<Penangan> {
  const asal = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: (e) => {
      asal.current = document.activeElement as HTMLElement | null;
      onOpenAutoFocus?.(e);
    },
    onCloseAutoFocus: (e) => {
      onCloseAutoFocus?.(e);
      if (e.defaultPrevented || !asal.current?.isConnected || asal.current === document.body) return;
      e.preventDefault();
      asal.current.focus();
    },
  };
}
