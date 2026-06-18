"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSession, verifyPassword, clearSession } from "@/lib/auth";
import { getChain } from "@/lib/chain";
import { logAudit } from "@/lib/audit";

const registerSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type ActionState = { error?: string; ok?: boolean; message?: string };

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "An account with this email already exists" };

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await hashPassword(password), role: "INVESTOR" },
  });

  // Mock wallet provisioning: create a Stellar account + faucet USDC so the
  // investment flow works immediately. Real wallets (Freighter, WalletConnect)
  // plug in here later.
  const account = await getChain().createAccount({
    name: `${name}'s settlement wallet`,
    kind: "USER",
  });
  await getChain().fundUsdc(account.address, 500_000_000_000_00n, "Registration faucet");
  await prisma.wallet.create({
    data: { userId: user.id, address: account.address, label: "Settlement wallet", isDefault: true },
  });
  await prisma.stellarAccount.update({
    where: { address: account.address },
    data: { name: `${name}'s settlement wallet` },
  });

  await logAudit(user.id, user.email, "user.registered", "User", user.id, {
    wallet: account.address,
  });
  await setSession(user.id);
  redirect("/app/overview");
}

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "Invalid email or password" };
  }
  await setSession(user.id);
  if (user.role === "ADMIN") redirect("/admin/offerings");
  if (user.role === "SPONSOR") redirect("/console");
  redirect("/app/overview");
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/");
}
