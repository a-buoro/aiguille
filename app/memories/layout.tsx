import { AiguilleShell } from "@/components/aiguille/aiguille-shell";
import { auth } from "@/auth";
import { getSidebarContext, placeholderSidebar } from "@/lib/aiguille/sidebar-data";
import { isDatabaseConfigured } from "@/lib/is-database-configured";

export default async function MemoriesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const ctx =
    isDatabaseConfigured() && session?.user?.id
      ? await getSidebarContext(session.user.id)
      : placeholderSidebar();

  return (
    <AiguilleShell
      footballTeams={ctx.footballTeams}
      rugbyTeams={ctx.rugbyTeams}
      stadiums={ctx.stadiums}
    >
      {children}
    </AiguilleShell>
  );
}
