"use server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession } from "@/server/auth/session";
import { newId } from "@/lib/id";
import type { FormState } from "./types";

const SignUp = z.object({
  name: z.string().trim().min(1, "Tell us your name."),
  email: z.email("Enter a valid email.").transform((e) => e.toLowerCase()),
  password: z.string().min(8, "Use at least 8 characters."),
});

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const parsed = SignUp.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { name, email, password } = parsed.data;
  if (db.select().from(schema.users).where(eq(schema.users.email, email)).get())
    return { error: "An account with this email already exists." };
  const id = newId("usr_");
  db.insert(schema.users).values({ id, name, email, passwordHash: await hashPassword(password) }).run();
  db.insert(schema.profiles).values({ userId: id }).run();
  await createSession(id);
  redirect("/profile?welcome=1");
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = db.select().from(schema.users).where(eq(schema.users.email, email)).get();
  if (!user || !(await verifyPassword(password, user.passwordHash)))
    return { error: "That email and password don't match." };
  await createSession(user.id);
  redirect("/");
}

export async function signOut() {
  await destroySession();
  redirect("/sign-in");
}
