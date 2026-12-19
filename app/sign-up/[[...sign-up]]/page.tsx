import { Suspense } from "react";
import AuthForm from "@/app/components/AuthForm";

export default function SignUpPage() {
  return (
    <Suspense fallback={<p role="status">Loading account…</p>}>
      <AuthForm mode="sign-up" />
    </Suspense>
  );
}
