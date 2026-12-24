import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SessionProvider } from "next-auth/react";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { PermissionProvider } from "@/providers/permission-provider";
import { QueryProvider } from "@/providers/query-provider";
import { ThemeProvider } from "@/providers/theme-provider";

// Huruf buatan Indonesia dengan angka yang jelas di tabel padat.
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Jadwalin", template: "%s | Jadwalin" },
  description: "Menyusun jadwal mengajar sekolah tanpa bentrok",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${jakarta.variable} font-sans antialiased`}>
        <QueryProvider>
          <SessionProvider>
            <PermissionProvider>
              <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
                {children}
                <Toaster position="top-center" richColors />
              </ThemeProvider>
            </PermissionProvider>
          </SessionProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
