"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CircleDollarSign, LoaderCircle, LockKeyhole, Mail, UserRound } from "lucide-react";
import { loginSchema, registerSchema } from "@/lib/validations";
import type { z } from "zod";

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

export function AuthForm({ mode, developmentBypass = false }: { mode: "login" | "register"; developmentBypass?: boolean }) {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const login = useForm<LoginValues>({
    resolver: zodResolver(loginSchema) as Resolver<LoginValues>,
    defaultValues: { email: "", password: "" },
  });
  const register = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema) as Resolver<RegisterValues>,
    defaultValues: { name: "", email: "", password: "" },
  });
  const form = mode === "login" ? login : register;

  async function submit(values: LoginValues | RegisterValues) {
    setServerError("");
    setSubmitting(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Check your details and try again.");
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Could not sign you in.");
    } finally {
      setSubmitting(false);
    }
  }

  const emailError = form.formState.errors.email?.message;
  const passwordError = form.formState.errors.password?.message;
  const emailField = mode === "login" ? login.register("email") : register.register("email");
  const passwordField = mode === "login" ? login.register("password") : register.register("password");

  return <main className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,.95fr)]">
    <section className="relative hidden min-h-screen overflow-hidden border-r border-[var(--border)] bg-[#0d1718] p-10 lg:flex lg:flex-col lg:justify-between xl:p-14">
      <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "linear-gradient(rgba(99,215,162,.055) 1px, transparent 1px), linear-gradient(90deg, rgba(99,215,162,.055) 1px, transparent 1px)", backgroundSize: "42px 42px", maskImage: "linear-gradient(to bottom, black, transparent 90%)" }} />
      <Link href="/" className="relative flex items-center gap-3"><span className="grid size-10 place-items-center rounded-lg border border-[#345149] bg-[#10231e] text-[var(--green)]"><CircleDollarSign size={20} /></span><span className="text-sm font-semibold tracking-[.05em]">LEDGER</span></Link>
      <div className="relative max-w-[560px] pb-10"><p className="mb-4 text-[10px] font-medium uppercase tracking-[.18em] text-[var(--green)]">Private trading journal</p><h1 className="text-[42px] font-semibold leading-[1.12] text-[#eef3f1] xl:text-[52px]">A sharper view of every decision.</h1><p className="mt-5 max-w-[440px] text-sm leading-6 text-[#9eadae]">Track the numbers that matter. Keep your process honest, your history precise, and your balance in view.</p><div className="mt-9 flex items-center gap-5 border-t border-[#2b3c3d] pt-5 text-[10px] uppercase tracking-[.12em] text-[#849294]"><span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-[var(--green)]" />Decimal-based records</span><span>Private by account</span></div></div>
      <p className="relative text-[10px] text-[#68797d]">LEDGER / TRADING JOURNAL</p>
    </section>
    <section className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10 lg:px-14 xl:px-20">
      <div className="mx-auto w-full max-w-[390px]">
        <Link href="/" className="mb-10 flex items-center gap-2 text-sm font-semibold tracking-[.05em] lg:hidden"><CircleDollarSign size={20} className="text-[var(--green)]" />LEDGER</Link>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-[.16em] text-[#809095]">{mode === "login" ? "Welcome back" : "New workspace"}</p>
        <h2 className="text-[27px] font-semibold text-[#edf2f0]">{mode === "login" ? "Sign in to Ledger" : "Create your account"}</h2>
        <p className="mt-2 text-[13px] text-[#8b999d]">{mode === "login" ? "Your journal and performance history are waiting." : "Start tracking your trading performance."}</p>
        {serverError && <p role="alert" className="mt-5 rounded-md border border-[#744441] bg-[#251816] px-3 py-2.5 text-xs text-[#ffaaa2]">{serverError}</p>}
        <form onSubmit={form.handleSubmit(submit)} className="mt-7 space-y-4">
          {mode === "register" && <label className="block text-[11px] font-medium text-[#aebabc]">Name<div className="relative mt-1.5"><UserRound size={15} className="absolute left-3 top-3 text-[#7b8b90]" /><input autoComplete="name" className="h-10 w-full rounded-md border border-[var(--border)] bg-[#0e1619] pl-9 pr-3 text-sm text-[#e2eae8] outline-none focus:border-[#4e87bf]" placeholder="Your name" {...register.register("name")} /></div>{register.formState.errors.name && <span className="mt-1 block text-[10px] text-[#ff938c]">Enter a name.</span>}</label>}
          <label className="block text-[11px] font-medium text-[#aebabc]">Email address<div className="relative mt-1.5"><Mail size={15} className="absolute left-3 top-3 text-[#7b8b90]" /><input type="email" autoComplete="email" className="h-10 w-full rounded-md border border-[var(--border)] bg-[#0e1619] pl-9 pr-3 text-sm text-[#e2eae8] outline-none focus:border-[#4e87bf]" placeholder="you@example.com" {...emailField} /></div>{emailError && <span className="mt-1 block text-[10px] text-[#ff938c]">Enter a valid email address.</span>}</label>
          <label className="block text-[11px] font-medium text-[#aebabc]">Password<div className="relative mt-1.5"><LockKeyhole size={15} className="absolute left-3 top-3 text-[#7b8b90]" /><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} className="h-10 w-full rounded-md border border-[var(--border)] bg-[#0e1619] pl-9 pr-3 text-sm text-[#e2eae8] outline-none focus:border-[#4e87bf]" placeholder={mode === "register" ? "At least 12 characters" : "Your password"} {...passwordField} /></div>{passwordError && <span className="mt-1 block text-[10px] text-[#ff938c]">{mode === "register" ? "Use at least 12 characters." : "Enter your password."}</span>}</label>
          <button disabled={submitting} className="focus-ring mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#317dd1] text-xs font-medium text-white hover:bg-[#448ee0] disabled:opacity-60">{submitting ? <LoaderCircle size={15} className="animate-spin" /> : <>{mode === "login" ? "Sign in" : "Create account"}<ArrowRight size={14} /></>}</button>
        </form>
        <p className="mt-6 text-center text-xs text-[#8c999d]">{mode === "login" ? "New to Ledger?" : "Already have an account?"} <Link href={mode === "login" ? "/register" : "/login"} className="font-medium text-[#85baff] hover:text-white">{mode === "login" ? "Create an account" : "Sign in"}</Link></p>
        {mode === "login" && developmentBypass && <div className="mt-7 border-t border-[var(--border)] pt-5 text-center"><p className="mb-3 text-[10px] text-[#849195]">Local development mode is enabled</p><Link href="/dashboard" className="focus-ring inline-flex h-9 items-center justify-center gap-2 rounded-md border border-[#345149] px-3 text-xs text-[#9cdbbc] hover:bg-[#14231d]">Open demo workspace<ArrowRight size={13} /></Link></div>}
        <p className="mt-8 text-center text-[10px] leading-5 text-[#6f7e82]">Your financial records are private to your account.</p>
      </div>
    </section>
  </main>;
}