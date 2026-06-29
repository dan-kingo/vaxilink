"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Home,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { VaccinationRouteMap } from "@/components/brand/vaccination-route-map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForgotPassword, useLogin } from "@/hooks/use-auth";
import { useAuthStore } from "@/store/authStore";
import { getErrorMessage } from "@/lib/axios";
import { toast } from "sonner";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { mutate: login, isPending } = useLogin();
  const { mutate: forgotPassword, isPending: isForgotPending } = useForgotPassword();
  const clearAuth = useAuthStore((s) => s.clear);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onForgotPassword = async () => {
    setFormError(null);
    setForgotNotice(null);
    // Reuse the email field — it must be a valid address before we send.
    const emailOk = await trigger("email");
    if (!emailOk) {
      setFormError("Enter your email above, then click “Forgot password?”.");
      return;
    }
    const email = getValues("email");
    const redirectTo =
      typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined;
    forgotPassword(
      { email, ...(redirectTo ? { redirectTo } : {}) },
      {
        onSuccess: () =>
          setForgotNotice("If that email has an account, a reset link is on its way."),
        onError: (error) => setFormError(getErrorMessage(error)),
      },
    );
  };

  const onSubmit = (values: LoginForm) => {
    setFormError(null);
    login(values, {
      onSuccess: (data) => {
        // The portal is admin-only — reject other roles client-side.
        if (data.profile.role !== "admin") {
          clearAuth();
          setFormError("This portal is restricted to administrator accounts.");
          return;
        }
        toast.success("Signed in successfully");
        router.replace("/dashboard");
      },
      onError: (error) => {
        setFormError(getErrorMessage(error));
      },
    });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Branding panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        {/* Layered animated gradient backdrop */}
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#1e3a8a_0%,#2563eb_45%,#16a34a_115%)]" />
        <div className="vx-drift absolute -top-28 -right-24 size-96 rounded-full bg-white/15 blur-3xl" />
        <div className="vx-drift absolute -bottom-32 -left-24 size-[26rem] rounded-full bg-success/40 blur-3xl [animation-delay:6s]" />

        {/* Map grid + animated home-visit route */}
        <div className="absolute inset-0 vx-map-grid [mask-image:radial-gradient(130%_120%_at_55%_35%,black,transparent_78%)]" />
        <VaccinationRouteMap className="absolute inset-x-0 top-0 h-[68%] w-full opacity-95" />
        {/* Scrim so the bottom copy stays legible over the map */}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#15803d]/70 via-[#1d4ed8]/30 to-transparent" />

        {/* Logo */}
        <div className="relative w-fit  px-4 py-3 shadow-lg shadow-black/10 ">
          <Logo size={30} />
        </div>

        {/* Hero copy */}
        <div className="relative space-y-4">
          

          {/* Map legend */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-64 text-xs text-white/80">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-success ring-2 ring-white/40" />
              Health post
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Home className="size-3.5" />
              Homes visited
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-white ring-2 ring-primary/60" />
              Health worker en route
            </span>
          </div>
        </div>

        {/* Trust footer */}
       
      </div>

      {/* Form panel */}
      <div className="relative flex items-center justify-center overflow-hidden bg-background p-6 sm:p-10">
        {/* Subtle ambient background */}
        <div className="pointer-events-none absolute inset-0 text-foreground/[0.025] vx-dot-grid" />
        <div className="pointer-events-none absolute -top-24 right-0 size-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 -left-10 size-72 rounded-full bg-success/10 blur-3xl" />

        <div className="vx-fade-up relative w-full max-w-md">
          <div className="rounded-3xl border border-border/70 bg-card/80 p-6 shadow-xl shadow-primary/5 backdrop-blur-xl sm:p-9">
            {/* Brand logo */}
            <div className="mb-6 w-fit  bg-card px-4 py-3 shadow-sm ring-1 ring-border/70">
              <Logo size={28} />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Welcome back
              </h1>
              <p className="text-sm text-muted-foreground">
                Sign in to your administrator account to continue.
              </p>
            </div>

            {formError ? (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{formError}</span>
              </div>
            ) : null}

            {forgotNotice ? (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-sm text-primary">
                <Mail className="mt-0.5 size-4 shrink-0" />
                <span>{forgotNotice}</span>
              </div>
            ) : null}

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="mt-6 space-y-5"
              noValidate
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="text-sm font-medium text-foreground"
                >
                  Email address
                </label>
                <div className="group relative rounded-xl ring-primary/30 transition focus-within:ring-4">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="admin@vaxilink.gov.et"
                    className="h-11 rounded-xl pl-9"
                    aria-invalid={!!errors.email}
                    {...register("email")}
                  />
                </div>
                {errors.email ? (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-foreground"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={onForgotPassword}
                    disabled={isForgotPending}
                    className="text-xs font-medium text-primary hover:underline disabled:opacity-60"
                  >
                    {isForgotPending ? "Sending…" : "Forgot password?"}
                  </button>
                </div>
                <div className="group relative rounded-xl ring-primary/30 transition focus-within:ring-4">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="h-11 rounded-xl pr-10 pl-9"
                    aria-invalid={!!errors.password}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
                {errors.password ? (
                  <p className="text-xs text-destructive">
                    {errors.password.message}
                  </p>
                ) : null}
              </div>

              <Button
                type="submit"
                size="lg"
                className="group h-11 w-full rounded-xl bg-gradient-to-r from-primary to-success text-base shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30 hover:brightness-105"
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            © 2026 VaxiLink · Health Information Portal
          </p>
        </div>
      </div>
    </div>
  );
}
