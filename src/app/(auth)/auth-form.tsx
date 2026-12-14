"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp } from "@/server/actions/auth";
import { Field, FormMessage } from "@/components/ui/fields";
import { Arrow, SubmitButton } from "@/components/ui/button";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [state, action] = useActionState(mode === "sign-in" ? signIn : signUp, undefined);
  const up = mode === "sign-up";
  return (
    <form action={action} className="rise space-y-8">
      <div>
        <p className="label mb-4">{up ? "Create your account" : "Welcome back"}</p>
        <h1 className="display text-[56px]">{up ? "Begin." : "Sign in."}</h1>
      </div>
      {up && <Field label="Name" name="name" autoComplete="name" required />}
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Password" name="password" type="password" autoComplete={up ? "new-password" : "current-password"} minLength={up ? 8 : undefined} required />
      <FormMessage state={state} />
      <div className="flex items-center justify-between pt-2">
        <SubmitButton pendingLabel={up ? "Creating" : "Signing in"}>
          {up ? "Create account" : "Continue"} <Arrow />
        </SubmitButton>
        <Link href={up ? "/sign-in" : "/sign-up"} className="link text-[13.5px] text-muted hover:text-ink">
          {up ? "I have an account" : "Create an account"}
        </Link>
      </div>
    </form>
  );
}
