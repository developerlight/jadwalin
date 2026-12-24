"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { loginSchema, type LoginInput } from "./_validations/schemas";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const error = searchParams.get("error");
  const errorMessages: Record<string, string> = {
    AccountDeactivated: "Akun Anda telah dinonaktifkan. Hubungi administrator.",
    AccessDenied: "Akses ditolak. Silakan login kembali.",
  };

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginInput) => {
    try {
      setIsLoading(true);
      form.clearErrors("username"); // Clear previous error

      const result = await signIn("credentials", {
        username: data.username,
        password: data.password,
        redirect: false,
        // Tanpa ini, ?error= di alamat halaman terbaca sebagai login gagal.
        redirectTo: `${window.location.origin}/dashboard`,
      });

      if (result?.error) {
        form.setError("username", {
          type: "manual",
          message: "Username atau password salah. Silakan coba lagi.",
        });
        return;
      }

      if (result?.ok) {
        toast.success("Login berhasil", {
          description: "Membuka beranda",
        });
        router.push("/dashboard");
        router.refresh();
      }
    } catch (error) {
      console.error("Login error:", error);
      form.setError("username", {
        type: "manual",
        message: "Terjadi kesalahan. Silakan coba lagi.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-primary">
            <h1 className="text-2xl font-bold">Jadwalin</h1>
          </CardTitle>
          <CardDescription>
            Masuk untuk menyusun atau melihat jadwal mengajar
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && errorMessages[error] && (
            <div role="alert" className="mb-4 flex gap-2 rounded-md border border-destructive p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>{errorMessages[error]}</p>
            </div>
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="Username Anda"
                        autoComplete="username"
                        readOnly={isLoading}
                        {...field}
                        onChange={(e) => {
                          field.onChange(e.target.value.toLowerCase());
                        }}
                      />
                    </FormControl>
                    <FormMessage role="alert" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="Password Anda"
                          autoComplete="current-password"
                          className="pr-11"
                          readOnly={isLoading}
                          {...field}
                        />
                      </FormControl>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                        className="absolute right-0 top-0 flex h-full w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                        disabled={isLoading}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isLoading ? "Memeriksa..." : "Masuk"}
              </Button>
            </form>
          </Form>

          {process.env.NODE_ENV === "development" && (
            <div className="mt-4 text-center text-sm text-muted-foreground">
              <p>
                Akun awal: <strong>superadmin</strong> /{" "}
                <strong>123456</strong>
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-dvh items-center justify-center bg-muted px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-primary">Jadwalin</CardTitle>
            <CardDescription role="status">Memuat...</CardDescription>
          </CardHeader>
        </Card>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
