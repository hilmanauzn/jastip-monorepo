"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { Button, Input } from "@jastip/ui";
import { useLogin } from "@jastip/api-client";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Building2,
  Sun,
  Moon,
  Check,
} from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

type LoginFormData = z.infer<typeof loginSchema>;

interface DemoAccount {
  email: string;
  password: string;
  role: string;
  desc: string;
}

const demoAccounts: readonly DemoAccount[] = [
  {
    email: "admin@jastip.com",
    password: "password123",
    role: "Super Admin",
    desc: "Kelola semua toko",
  },
  {
    email: "admin@toko-a.com",
    password: "password123",
    role: "Admin Toko A",
    desc: "Kelola Toko A",
  },
  {
    email: "staff@toko-a.com",
    password: "password123",
    role: "Staff Toko A",
    desc: "POS & Pesanan",
  },
] as const;

function getMotionProps(isMounted: boolean, index: number) {
  if (!isMounted) {
    return { initial: false, animate: { opacity: 1, x: 0 } };
  }
  return {
    initial: { opacity: 0, x: -20 },
    animate: { opacity: 1, x: 0 },
    transition: {
      duration: 0.3,
      ease: "easeOut" as const,
      delay: 0.15 + index * 0.05,
    },
  };
}

function getCheckMotionProps(isMounted: boolean) {
  if (!isMounted) {
    return { initial: false, animate: { scale: 1, rotate: 0 } };
  }
  return {
    initial: { scale: 0, rotate: -180 },
    animate: { scale: 1, rotate: 0 },
    exit: { scale: 0, rotate: 180 },
    transition: { duration: 0.2, ease: "easeOut" as const },
  };
}

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/dashboard";
  const { mutate: login, isPending, error: apiError } = useLogin();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [selectedDemo, setSelectedDemo] = useState<DemoAccount | null>(null);
  const [isDark, setIsDark] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const emailValue = watch("email");
  const passwordValue = watch("password");

  useEffect(() => {
    const saved = localStorage.getItem("dash-theme");
    if (saved) setIsDark(saved === "dark");
  }, []);

  useEffect(() => {
    localStorage.setItem("dash-theme", isDark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const handleDemoClick = (account: (typeof demoAccounts)[0]) => {
    setSelectedDemo(account);
    setValue("email", account.email, { shouldValidate: true });
    setValue("password", account.password, { shouldValidate: true });
    setFormError("");
  };

  const onSubmit = async (data: LoginFormData) => {
    setFormError("");
    setIsSubmitting(true);
    login(data, {
      onSuccess: () => {
        setIsSubmitting(false);
        router.push(redirect);
        router.refresh();
      },
      onError: (err: any) => {
        setIsSubmitting(false);
        setFormError(
          err?.response?.data?.error || "Login gagal. Silakan coba lagi.",
        );
      },
    });
  };

  const errorMessage =
    formError || (apiError instanceof Error ? apiError.message : "");

  const isFormFilled = emailValue && passwordValue;

  return (
    <motion.div
      initial={isMounted ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
      className="min-h-screen flex items-center justify-center px-4 py-12 relative bg-background"
    >
      {/* Tinted frame — framed-sheet feel */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-accent/10 blur-3xl" />
      </div>

      {/* Theme toggle — top right */}
      <button
        onClick={() => setIsDark((d) => !d)}
        className="absolute top-6 right-6 z-10 p-2 rounded-lg bg-card border border-border hover:bg-secondary transition-spring duration-150 touch-target"
        aria-label={isDark ? "Mode terang" : "Mode gelap"}
        aria-pressed={isDark}
      >
        {isDark ? (
          <Sun className="h-5 w-5 text-foreground" aria-hidden="true" />
        ) : (
          <Moon className="h-5 w-5 text-foreground" aria-hidden="true" />
        )}
      </button>

      {/* Main card — shaped like a struk (receipt) */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1], delay: 0.1 }}
        className="relative z-10 w-full max-w-sm"
      >
        <div className="relative">
          {/* Struk top perforation */}
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-sm flex justify-center pointer-events-none"
            aria-hidden="true"
          >
            <div className="relative w-full h-4 bg-transparent">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="absolute top-0 w-1 h-1 bg-border rounded-full"
                  style={{ left: `${10 + i * 11.5}%` }}
                />
              ))}
            </div>
          </div>

          {/* Login card — white sheet with warm edge */}
          <div className="relative bg-card border border-border rounded-2xl shadow-warm-lg overflow-hidden">
            {/* Brand header — like struk header */}
            <div className="px-6 py-5 border-b border-border bg-secondary/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary">
                    <Building2
                      className="h-5 w-5 text-primary-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <h1 className="text-lg font-semibold text-foreground tracking-tight">
                      Jastip<span className="text-primary">Admin</span>
                    </h1>
                    <p className="text-xs text-muted-foreground">
                      Dashboard toko jasa titip
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-success bg-success-bg rounded-full">
                  <Check className="h-3 w-3" aria-hidden="true" />
                  Demo mode
                </span>
              </div>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="p-6 space-y-5"
              noValidate
            >
              {errorMessage && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive flex items-start gap-2"
                  role="alert"
                  aria-live="assertive"
                >
                  <svg
                    className="flex-shrink-0 mt-0.5 h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{errorMessage}</span>
                </motion.div>
              )}

              <AnimatePresence mode="wait">
                {!errorMessage && (
                  <motion.div
                    key="form-fields"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
                    className="space-y-5"
                  >
                    {/* Email field */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="email"
                        className="block text-sm font-medium text-foreground"
                      >
                        Email
                      </label>
                      <Input
                        {...register("email")}
                        id="email"
                        type="email"
                        placeholder="admin@jastip.com"
                        leftIcon={
                          <Mail className="h-4 w-4" aria-hidden="true" />
                        }
                        rightElement={
                          emailValue && (
                            <button
                              type="button"
                              onClick={() => setValue("email", "")}
                              className="text-muted-foreground hover:text-foreground transition-colors"
                              aria-label="Hapus email"
                            >
                              <svg
                                className="h-4 w-4"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                aria-hidden="true"
                              >
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                              </svg>
                            </button>
                          )
                        }
                        error={errors.email?.message}
                        size="md"
                        autoComplete="email"
                        aria-describedby={
                          errors.email ? "email-error" : undefined
                        }
                      />
                    </div>

                    {/* Password field */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="password"
                          className="block text-sm font-medium text-foreground"
                        >
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="text-xs text-primary hover:text-primary/80 font-medium transition-colors touch-target"
                        >
                          {showPassword ? "Sembunyikan" : "Tampilkan"}
                        </button>
                      </div>
                      <Input
                        {...register("password")}
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        leftIcon={
                          <Lock className="h-4 w-4" aria-hidden="true" />
                        }
                        rightElement={
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="text-muted-foreground hover:text-foreground transition-colors touch-target"
                            aria-label={
                              showPassword
                                ? "Sembunyikan password"
                                : "Tampilkan password"
                            }
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        }
                        error={errors.password?.message}
                        size="md"
                        autoComplete="current-password"
                        aria-describedby={
                          errors.password ? "password-error" : undefined
                        }
                      />
                    </div>

                    {/* Remember me & Forgot password */}
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20 focus:ring-2 transition-colors"
                          aria-describedby="remember-desc"
                        />
                        <span>Ingat saya</span>
                        <span id="remember-desc" className="sr-only">
                          Simpan status login di perangkat ini
                        </span>
                      </label>
                      <Link
                        href="/auth/forgot-password"
                        className="text-sm text-primary hover:text-primary/80 font-medium transition-colors touch-target"
                      >
                        Lupa kata sandi?
                      </Link>
                    </div>

                    {/* Submit button */}
                    <Button
                      type="submit"
                      variant="default"
                      size="lg"
                      fullWidth
                      loading={isPending || isSubmitting}
                      loadingText="Memproses..."
                      className="touch-target-comfortable font-semibold transition-spring duration-150 hover:shadow-warm-md active:scale-[0.98] active:shadow-warm-sm"
                      disabled={isPending || isSubmitting || !isFormFilled}
                    >
                      <span className="flex items-center justify-center gap-2">
                        Masuk ke dashboard
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </Button>

                    {/* Divider */}
                    <div className="relative my-2">
                      <div
                        className="absolute inset-0 flex items-center"
                        aria-hidden="true"
                      >
                        <div className="w-full border-t border-border" />
                      </div>
                      <div className="relative flex justify-center text-xs text-muted-foreground">
                        <span className="bg-card px-2">
                          Atau coba akun demo
                        </span>
                      </div>
                    </div>

                    {/* Demo account picker — the live fragment */}
                    <DemoAccountPicker
                      accounts={demoAccounts}
                      selected={selectedDemo}
                      onSelect={handleDemoClick}
                      onClear={() => {
                        setSelectedDemo(null);
                        setValue("email", "", { shouldValidate: true });
                        setValue("password", "", { shouldValidate: true });
                      }}
                    />

                    {/* Register link */}
                    <p className="text-sm text-muted-foreground text-center">
                      Belum punya akun?{" "}
                      <Link
                        href="/auth/register"
                        className="text-primary hover:text-primary/80 font-medium transition-colors touch-target"
                      >
                        Daftar sekarang
                      </Link>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>

          {/* Struk bottom perforation */}
          <div
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-sm flex justify-center pointer-events-none"
            aria-hidden="true"
          >
            <div className="relative w-full h-4 bg-transparent">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="absolute bottom-0 w-1 h-1 bg-border rounded-full"
                  style={{ left: `${10 + i * 11.5}%` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Footer note */}
        <p className="mt-6 text-center text-xs text-muted-foreground max-w-sm mx-auto">
          Dibangun untuk toko kecil, bukan enterprise.
        </p>
      </motion.div>
    </motion.div>
  );
}

/* Demo Account Picker — the live product fragment */
function DemoAccountPicker({
  accounts,
  selected,
  onSelect,
  onClear,
}: {
  accounts: readonly DemoAccount[];
  selected: DemoAccount | null;
  onSelect: (account: DemoAccount) => void;
  onClear: () => void;
}) {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <div className="space-y-2" role="group" aria-label="Pilih akun demo">
      {accounts.map((account, index) => (
        <motion.button
          key={account.email}
          type="button"
          onClick={() => onSelect(account)}
          {...getMotionProps(isMounted, index)}
          className={`
            w-full relative group p-3 rounded-xl border transition-spring duration-150
            touch-target-comfortable text-left
            ${
              selected?.email === account.email
                ? "border-primary bg-primary/5"
                : "border-border bg-card hover:bg-secondary/50 hover:border-primary/50"
            }
          `}
          aria-pressed={selected?.email === account.email}
          aria-current={selected?.email === account.email ? "true" : "false"}
        >
          <div className="flex items-start gap-3">
            <div
              className={`
              flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center
              ${
                selected?.email === account.email
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-foreground"
              }
            `}
              aria-hidden="true"
            >
              <Building2 className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {account.role}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {account.desc}
              </p>
            </div>
            {selected?.email === account.email && (
              <motion.div
                {...getCheckMotionProps(isMounted)}
                className="flex-shrink-0 text-primary"
                aria-hidden="true"
              >
                <Check className="h-5 w-5" />
              </motion.div>
            )}
          </div>
          {/* Subtle highlight bar on hover/selected */}
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: selected?.email === account.email ? "100%" : 0 }}
            transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
            className="absolute left-0 bottom-0 h-0.5 bg-primary rounded-bl-xl rounded-br-xl"
            aria-hidden="true"
          />
        </motion.button>
      ))}
      {selected && (
        <motion.button
          type="button"
          onClick={onClear}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
          className="w-full text-sm text-muted-foreground hover:text-foreground font-medium transition-colors touch-target py-2"
        >
          Ganti akun
        </motion.button>
      )}
    </div>
  );
}
