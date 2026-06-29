import { ArrowRight, CheckCircle, Smartphone, Sparkles } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ConfirmedPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4 sm:p-8">
      {/* Layered animated gradient backdrop */}
      <div className="absolute inset-0 bg-[linear-gradient(135deg,#1e3a8a_0%,#2563eb_45%,#16a34a_115%)]" />
      <div className="vx-drift absolute -top-28 -right-24 size-96 rounded-full bg-white/15 blur-3xl" />
      <div className="vx-drift absolute -bottom-32 -left-24 size-[26rem] rounded-full bg-success/40 blur-3xl [animation-delay:6s]" />

      {/* Map grid overlay */}
      <div className="absolute inset-0 vx-map-grid [mask-image:radial-gradient(130%_120%_at_55%_35%,black,transparent_78%)]" />

      {/* Ambient glow orbs */}
      <div className="pointer-events-none absolute top-1/4 right-1/4 size-48 rounded-full bg-primary/20 blur-[100px]" />
      <div className="pointer-events-none absolute bottom-1/4 left-1/4 size-48 rounded-full bg-success/20 blur-[100px]" />

      <div className="vx-fade-up relative mx-auto w-full max-w-md">
        <Card className="border-white/20 bg-white/95 shadow-2xl shadow-black/20 backdrop-blur-xl dark:bg-card/95">
          <CardHeader className="items-center pb-2 pt-8 text-center">
            {/* Animated success icon */}
            <div className="vx-float mb-4 flex size-16 items-center justify-center rounded-full bg-success/10 ring-4 ring-success/20">
              <CheckCircle className="size-8 text-success" />
            </div>
            <CardTitle className="text-2xl font-semibold tracking-tight">
              Email Confirmed
            </CardTitle>
            <CardDescription className="mt-2 max-w-sm text-balance text-base text-muted-foreground">
              Your email has been successfully verified. You can now sign in to
              your VaxiLink account.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 pb-8">
            <Link href="/login" className="block">
              <Button
                size="lg"
                className="group h-11 w-full rounded-xl bg-gradient-to-r from-primary to-success text-base shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30 hover:brightness-105"
              >
                Go to Login
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border/60" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-3 text-muted-foreground">
                  Mobile app users
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3.5">
              <Smartphone className="mt-0.5 size-5 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  Return to the app
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Open the VaxiLink app on your phone and sign in with your
                  verified credentials to get started.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Sparkles className="size-3.5" />
              <span>Verified account — you&apos;re all set</span>
            </div>
          </CardContent>
        </Card>

        <div className="mt-8 flex flex-col items-center gap-3">
          <Logo size={24} />
          <p className="text-center text-xs text-white/70">
            © 2026 VaxiLink · Health Information Portal
          </p>
        </div>
      </div>
    </div>
  );
}
