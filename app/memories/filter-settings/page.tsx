import { redirect } from "next/navigation";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function FilterSettingsRedirect({ searchParams }: Props) {
  const raw = await searchParams;
  const next = new URLSearchParams();
  for (const [key, val] of Object.entries(raw)) {
    if (typeof val === "string" && val.length > 0) next.set(key, val);
    else if (Array.isArray(val)) {
      for (const v of val) {
        if (typeof v === "string" && v.length > 0) next.append(key, v);
      }
    }
  }
  const s = next.toString();
  redirect(s ? `/memories?${s}` : "/memories");
}
