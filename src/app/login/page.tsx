import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardBody } from "@/components/ui";
import { LoginForm } from "@/components/forms/auth-forms";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/app/overview");

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-center text-2xl font-bold tracking-tight text-zinc-900">Welcome back</h1>
      <p className="mt-1 text-center text-sm text-zinc-600">
        Sign in to manage your portfolio and investments.
      </p>
      <Card className="mt-6">
        <CardBody>
          <LoginForm />
        </CardBody>
      </Card>
      <p className="mt-4 text-center text-sm text-zinc-600">
        New here?{" "}
        <Link href="/register" className="font-medium text-emerald-700 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
