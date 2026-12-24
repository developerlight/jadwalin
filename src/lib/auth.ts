import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { db } from "@/lib/db";
import service from "@/lib/service.mjs";

type Instansi = ReturnType<typeof NextAuth>;
// Instansi NextAuth dibuat lambat saat permintaan pertama, supaya input service
// tidak dibaca saat build (`next build` mengimpor modul route tanpa lingkungan runtime).
let instansi: Instansi | undefined;

function nextauth(): Instansi {
  if (!instansi) {
    instansi = NextAuth({
      session: {
        strategy: "jwt",
      },
      pages: {
        signIn: "/login",
      },
      secret: service.input().authSecret.expose(),
      providers: [
        Credentials({
          name: "credentials",
          credentials: {
            username: { label: "Username", type: "text" },
            password: { label: "Password", type: "password" },
          },
          async authorize(credentials) {
            if (!credentials?.username || !credentials?.password) {
              throw new Error("Username and password required");
            }

            const user = await db()
              .orm.public.User.select(
                "id",
                "name",
                "username",
                "roleId",
                "password",
                "status",
                "deletedAt",
              )
              .where({ username: (credentials.username as string).toLowerCase() })
              .first();

            if (!user || !user.password) {
              throw new Error("Username atau password salah");
            }

            // Check soft delete
            if (user.deletedAt) {
              throw new Error("Akun telah dinonaktifkan. Hubungi administrator.");
            }

            // Check status
            if (!user.status) {
              throw new Error("Akun tidak aktif. Hubungi administrator.");
            }

            const isPasswordValid = await compare(
              credentials.password as string,
              user.password
            );

            if (!isPasswordValid) {
              throw new Error("Username atau password salah");
            }

            return {
              id: user.id,
              name: user.name,
              username: user.username,
              roleId: user.roleId,
            };
          },
        }),
      ],
      trustHost: true,
      callbacks: {
        async jwt({ token, user }) {
          // user hanya ada saat login. Pada permintaan berikutnya nilainya kosong.
          if (user) {
            token.id = user.id as string;
            token.name = user.name;
            token.username = (user as { username?: string | null }).username as string;
            token.roleId = (user as { roleId?: number | null }).roleId as number;
          }
          return token;
        },
        async session({ session, token }) {
          if (token && session.user) {
            session.user.id = token.id as string;
            session.user.name = token.name;
            session.user.username = token.username as string;
            session.user.roleId = token.roleId as number;
          }
          return session;
        },
      },
    });
  }
  return instansi;
}

export function auth(...args: any[]): any {
  return (nextauth() as any).auth(...args);
}

export function signIn(...args: any[]): any {
  return (nextauth() as any).signIn(...args);
}

export function signOut(...args: any[]): any {
  return (nextauth() as any).signOut(...args);
}

export const handlers = {
  GET: (...args: any[]) => (nextauth() as any).handlers.GET(...args),
  POST: (...args: any[]) => (nextauth() as any).handlers.POST(...args),
};
