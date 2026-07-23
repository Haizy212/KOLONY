"use client";

import { useActionState } from "react";
import { loginAction, registerAction, type ActionState } from "@/actions/auth";
import { Button, ErrorNote, Field, Input } from "@/components/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(loginAction, {});
  return (
    <form action={action} className="space-y-4">
      {state.error ? <ErrorNote>{state.error}</ErrorNote> : null}
      <Field label="Email">
        <Input type="email" name="email" autoComplete="email" required />
      </Field>
      <Field label="Password">
        <Input type="password" name="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-center text-xs text-zinc-500">
        Demo accounts: <span className="font-mono">investor@kolony.dev</span> ·{" "}
        <span className="font-mono">sponsor@kolony.dev</span> ·{" "}
        <span className="font-mono">admin@kolony.dev</span> (password:{" "}
        <span className="font-mono">password123</span>)
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(registerAction, {});
  return (
    <form action={action} className="space-y-4">
      {state.error ? <ErrorNote>{state.error}</ErrorNote> : null}
      <Field label="Full name">
        <Input name="name" autoComplete="name" required />
      </Field>
      <Field label="Email">
        <Input type="email" name="email" autoComplete="email" required />
      </Field>
      <Field label="Password" hint="At least 8 characters">
        <Input type="password" name="password" autoComplete="new-password" required />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Creating account…" : "Create account"}
      </Button>
      <p className="text-center text-xs text-zinc-500">
        A mock Stellar settlement wallet is created and funded with testnet USDC.
      </p>
    </form>
  );
}
