import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardBody } from "@/components/ui";
import { RegisterForm } from "@/components/forms/auth-forms";

export const dynamic = "force-dynamic";

export const metadata = { title: "Create account" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/app/overview");

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-center text-2xl font-bold tracking-tight text-zinc-900">
        Create your account
      </h1>
      <p className="mt-1 text-center text-sm text-zinc-600">
        A mock Stellar settlement wallet is created and funded with testnet USDC so
        you can try the full investment flow.
      </p>
      <Card className="mt-6">
        <CardBody>
          <RegisterForm />
        </CardBody>
      </Card>
      <p className="mt-4 text-center text-sm text-zinc-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-emerald-700 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
