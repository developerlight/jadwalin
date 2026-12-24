import { cn } from "@/lib/utils";

const LABEL = { DRAFT: "Draf", FINAL: "Final", ARSIP: "Arsip" } as const;

export function Status({ nilai }: { nilai: keyof typeof LABEL }) {
  return (
    <span
      className={cn(
        "rounded-sm border px-2 py-0.5 text-xs font-semibold",
        nilai === "FINAL" && "border-primary bg-accent text-primary",
        nilai === "DRAFT" && "border-kapur-garis bg-kapur text-kapur-teks",
        nilai === "ARSIP" && "bg-muted text-muted-foreground",
      )}
    >
      {LABEL[nilai]}
    </span>
  );
}
