import { Suspense } from "react";

import { SignInForm } from "./sign-in-form";

export default function MemoriesSignInPage() {
  return (
    <Suspense fallback={<p className="text-sm text-neutral-500">Loading...</p>}>
      <SignInForm />
    </Suspense>
  );
}
