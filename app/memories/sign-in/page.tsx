import { Suspense } from "react";

import { googleAuthEnabled } from "@/auth";

import { SignInForm } from "./sign-in-form";

export const metadata = {
  title: "Sign in",
  description: "Sign in to continue on L'Aiguille",
};

function SignInFallback() {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-5xl items-center justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-md rounded-[28px] border border-white/12 bg-white/[0.04] p-6 shadow-[0_28px_70px_-28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-8 md:p-9">
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="h-3 w-20 rounded-full bg-white/10" />
            <div className="h-10 w-40 rounded-full bg-white/10" />
            <div className="h-5 w-full max-w-[20rem] rounded-full bg-white/10" />
          </div>
          <div className="space-y-3">
            <div className="h-[4.5rem] rounded-2xl bg-white/[0.05]" />
            <div className="h-11 rounded-xl bg-white/90" />
          </div>
          <div className="h-8 w-28 rounded-full bg-white/[0.05]" />
        </div>
      </div>
    </div>
  );
}

export default function MemoriesSignInPage() {
  return (
    <Suspense fallback={<SignInFallback />}>
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-5xl items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md rounded-[28px] border border-white/12 bg-white/[0.04] p-6 shadow-[0_28px_70px_-28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-8 md:p-9">
          <SignInForm
            googleSignInReady={googleAuthEnabled}
            showDevHints={process.env.NODE_ENV === "development"}
          />
        </div>
      </div>
    </Suspense>
  );
}
