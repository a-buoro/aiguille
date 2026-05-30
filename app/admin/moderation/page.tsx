import { ReportStatus } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getAdminSession } from "@/lib/auth/admin";
import { isDatabaseConfigured } from "@/lib/is-database-configured";
import { prisma } from "@/lib/prisma";

import {
  deleteReportedMemory,
  dismissAllForMemory,
  updateReportStatus,
} from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Moderation",
  robots: { index: false, follow: false },
};

const STATUS_TABS: Array<{ value: ReportStatus | "ALL"; label: string }> = [
  { value: ReportStatus.PENDING, label: "Pending" },
  { value: ReportStatus.REVIEWED, label: "Reviewed" },
  { value: ReportStatus.DISMISSED, label: "Dismissed" },
  { value: ReportStatus.ACTIONED, label: "Actioned" },
  { value: "ALL", label: "All" },
];

const STATUS_BADGE: Record<ReportStatus, string> = {
  PENDING: "border-amber-300/30 bg-amber-300/10 text-amber-100",
  REVIEWED: "border-sky-300/30 bg-sky-300/10 text-sky-100",
  DISMISSED: "border-white/15 bg-white/[0.04] text-white/55",
  ACTIONED: "border-red-300/30 bg-red-300/10 text-red-100",
};

function resolveFilter(value: string | undefined): ReportStatus | "ALL" {
  if (
    value === ReportStatus.REVIEWED ||
    value === ReportStatus.DISMISSED ||
    value === ReportStatus.ACTIONED ||
    value === "ALL"
  ) {
    return value;
  }
  return ReportStatus.PENDING;
}

function memoryHeadline(memory: {
  category: string;
  title: string | null;
  locationName: string | null;
  description: string;
  match: { team1Name: string; team2Name: string } | null;
}): string {
  if (memory.category === "GAMEDAY" && memory.match) {
    return `${memory.match.team1Name} vs ${memory.match.team2Name}`;
  }
  return (
    memory.title?.trim() ||
    memory.locationName?.trim() ||
    memory.description.trim().slice(0, 60) ||
    "Untitled memory"
  );
}

export default async function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getAdminSession();
  if (!session) notFound();
  if (!isDatabaseConfigured()) notFound();

  const params = await searchParams;
  const rawFilter = Array.isArray(params.status) ? params.status[0] : params.status;
  const filter = resolveFilter(rawFilter);

  const reports = await prisma.memoryReport.findMany({
    where: filter === "ALL" ? {} : { status: filter },
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      reporterProfile: { select: { handle: true } },
      memory: {
        select: {
          id: true,
          category: true,
          title: true,
          locationName: true,
          description: true,
          createdAt: true,
          match: { select: { team1Name: true, team2Name: true } },
          profile: { select: { handle: true, displayName: true } },
          media: {
            where: { status: "READY" },
            orderBy: { sortOrder: "asc" },
            take: 1,
            select: { thumbUrl: true, smallUrl: true, url: true },
          },
        },
      },
    },
  });

  const pendingCount = await prisma.memoryReport.count({
    where: { status: ReportStatus.PENDING },
  });

  // Group reports by memory for a clearer moderation view.
  const groups = new Map<
    string,
    { memory: (typeof reports)[number]["memory"]; reports: typeof reports }
  >();
  for (const report of reports) {
    const existing = groups.get(report.memoryId);
    if (existing) {
      existing.reports.push(report);
    } else {
      groups.set(report.memoryId, { memory: report.memory, reports: [report] });
    }
  }

  const dateFmt = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <main className="min-h-dvh bg-[var(--aiguille-green)] px-4 py-8 text-white sm:px-6 md:px-10 md:py-12">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="space-y-2">
          <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-white/45">
            Admin
          </p>
          <h1 className="font-ticker text-[1.9rem] font-bold leading-none tracking-tight">
            Moderation queue
          </h1>
          <p className="text-sm text-white/55">
            {pendingCount} pending report{pendingCount === 1 ? "" : "s"} · signed in as{" "}
            {session.user?.email}
          </p>
        </header>

        <nav className="flex flex-wrap gap-2">
          {STATUS_TABS.map(tab => {
            const active = tab.value === filter;
            return (
              <Link
                key={tab.value}
                href={`/admin/moderation?status=${tab.value}`}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                  active
                    ? "border-white/25 bg-white/[0.08] text-white"
                    : "border-white/10 bg-white/[0.02] text-white/55 hover:border-white/18 hover:text-white"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {groups.size === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/12 bg-white/[0.02] px-6 py-12 text-center">
            <p className="font-ticker text-lg font-bold text-white/85">Nothing here</p>
            <p className="mt-1 text-sm text-white/50">
              No reports with this status. Enjoy the calm.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {[...groups.values()].map(({ memory, reports: memoryReports }) => {
              const cover =
                memory.media[0]?.thumbUrl ??
                memory.media[0]?.smallUrl ??
                memory.media[0]?.url ??
                null;
              return (
                <article
                  key={memory.id}
                  className="overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.03] shadow-[0_18px_50px_-30px_rgba(0,0,0,0.5)]"
                >
                  <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-black/30">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={cover}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2d4a38] to-[#0f1a14] text-xl">
                          ⚽
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full border border-red-300/30 bg-red-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-red-100">
                          {memoryReports.length} report{memoryReports.length === 1 ? "" : "s"}
                        </span>
                        <span className="text-xs text-white/45">
                          @{memory.profile.handle}
                        </span>
                      </div>
                      <h2 className="mt-2 truncate font-ticker text-lg font-bold tracking-tight">
                        {memoryHeadline(memory)}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-white/55">
                        {memory.description}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link
                          href={`/memories/${memory.id}`}
                          target="_blank"
                          className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/80 transition-colors hover:border-white/20 hover:text-white"
                        >
                          View memory ↗
                        </Link>
                        <form action={dismissAllForMemory}>
                          <input type="hidden" name="memoryId" value={memory.id} />
                          <button
                            type="submit"
                            className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/80 transition-colors hover:border-white/20 hover:text-white"
                          >
                            Dismiss all
                          </button>
                        </form>
                        <form action={deleteReportedMemory}>
                          <input type="hidden" name="memoryId" value={memory.id} />
                          <button
                            type="submit"
                            className="rounded-full border border-red-300/30 bg-red-500/80 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-500"
                          >
                            Delete memory
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>

                  <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                    {memoryReports.map(report => (
                      <li
                        key={report.id}
                        className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm text-white/82">{report.reason}</p>
                          <p className="mt-0.5 text-[11px] text-white/40">
                            {report.reporterProfile
                              ? `@${report.reporterProfile.handle}`
                              : "anonymous"}{" "}
                            · {dateFmt.format(report.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${STATUS_BADGE[report.status]}`}
                          >
                            {report.status}
                          </span>
                          {report.status !== ReportStatus.REVIEWED ? (
                            <form action={updateReportStatus}>
                              <input type="hidden" name="reportId" value={report.id} />
                              <input type="hidden" name="status" value={ReportStatus.REVIEWED} />
                              <button
                                type="submit"
                                className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-white/75 transition-colors hover:border-white/20 hover:text-white"
                              >
                                Reviewed
                              </button>
                            </form>
                          ) : null}
                          {report.status !== ReportStatus.DISMISSED ? (
                            <form action={updateReportStatus}>
                              <input type="hidden" name="reportId" value={report.id} />
                              <input type="hidden" name="status" value={ReportStatus.DISMISSED} />
                              <button
                                type="submit"
                                className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-white/75 transition-colors hover:border-white/20 hover:text-white"
                              >
                                Dismiss
                              </button>
                            </form>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
