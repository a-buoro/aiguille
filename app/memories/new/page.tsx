import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { isDatabaseConfigured } from "@/lib/is-database-configured";

import { NewMemoryForm } from "./new-memory-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "New memory",
  description: "Log a memory from a match on L'Aiguille",
};

export default async function NewMemoryPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-6 text-sm max-w-xl">
        <header className="space-y-2">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
            Create
          </p>
          <h1 className="font-display text-3xl text-white">New memory</h1>
        </header>
        <LocalSetupHint />
      </div>
    );
  }

  const session = await auth();
  if (!session?.user?.id) {
    redirect("/memories/sign-in?callbackUrl=/memories/new");
  }

  return <NewMemoryForm />;
}
