export const metadata = {
  title: "About",
  description: "About L'Aiguille",
};

export default function AboutPage() {
  return (
    <article className="max-w-2xl space-y-5 text-sm text-white/85 leading-relaxed">
      <h1 className="font-display text-4xl text-white">About L&apos;Aiguille</h1>
      <p>
        L&apos;Aiguille is a place to archive sporting memories: matches, atmosphere, and the
        people who shared the day with you.
      </p>
      <p>
        The feed is chronological by default, and you can refine it with filters from the
        sidebar: teams, stadiums, date, and co-users when memories are shared.
      </p>
      <p className="text-white/60">
        More collaborative memory features are being added incrementally.
      </p>
    </article>
  );
}

