import AccountScene from "@/app/components/AccountScene";
import { Suspense } from "react";
import AuthForm from "@/app/components/AuthForm";

export default function SignInPage() {
  return (
    <AccountScene>
      <Suspense fallback={<p className="account-status" role="status">Loading account.</p>}>
        <AuthForm mode="sign-in" />
      </Suspense>
    </AccountScene>
  );
}
