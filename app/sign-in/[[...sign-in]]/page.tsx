import { Suspense } from "react";
import AuthForm from "@/app/components/AuthForm";

export default function SignInPage() {
  return (
    <Suspense fallback={<p role="status">Loading account…</p>}>
      <AuthForm mode="sign-in" />
    </Suspense>
  );
}
