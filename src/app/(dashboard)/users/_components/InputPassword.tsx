"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

/** Isian password dengan tombol lihat. Properti diteruskan ke input agar label form menunjuk ke isiannya. */
export function InputPassword(props: React.ComponentProps<typeof Input>) {
  const [tampil, setTampil] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={tampil ? "text" : "password"} autoComplete="new-password" className="pr-11" />
      <button
        type="button"
        onClick={() => setTampil(!tampil)}
        aria-label={tampil ? "Sembunyikan password" : "Tampilkan password"}
        className="absolute right-0 top-0 flex h-full w-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
      >
        {tampil ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
    </div>
  );
}
