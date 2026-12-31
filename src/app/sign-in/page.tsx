import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";
import { redirectIfAuthenticated } from "@/lib/session";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to manage your bookings.",
  robots: { index: false, follow: false },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await redirectIfAuthenticated();
  // Sent here from a booking made with an email that already has an account.
  const known = (await searchParams).known === "1";

  return (
    <AuthShell
      title="Welcome back"
      lede={
        known
          ? "That email already has an account. Sign in to finish your booking; your dates are kept on the trip page."
          : "Sign in to see your bookings, payment status and confirmations."
      }
      footer={
        <>
          New here?{" "}
          <Link href="/sign-up" className="link-draw font-medium text-lake-700">
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-72" />}>
        <SignInForm />
      </Suspense>
    </AuthShell>
  );
}
