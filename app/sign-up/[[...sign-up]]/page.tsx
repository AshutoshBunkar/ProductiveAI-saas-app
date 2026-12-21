import { InlineActivity } from "@/app/components/Loading";
import AccountScene from "@/app/components/AccountScene";
import { Suspense } from "react";
import AuthForm from "@/app/components/AuthForm";

export default function SignUpPage() {
  return (
    <AccountScene>
      <Suspense fallback={<p className="account-status" role="status"><InlineActivity label="Loading account" /></p>}>
        <AuthForm mode="sign-up" />
      </Suspense>
    </AccountScene>
  );
}
