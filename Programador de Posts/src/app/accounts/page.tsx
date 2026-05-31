import Link from "next/link";
import { platformsForPhaseOne } from "@/lib/domain/content";

const platformLabels = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
} as const;

export default function AccountsPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Accounts</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {platformsForPhaseOne.map((platform) => (
          <div key={platform} className="rounded border bg-white p-4">
            <h2 className="font-medium">{platformLabels[platform]}</h2>
            <p className="mt-1 text-sm text-zinc-600">Not connected</p>
            <Link
              className="mt-3 inline-flex rounded bg-zinc-950 px-3 py-2 text-sm text-white"
              href={`/api/oauth/${platform}/start`}
            >
              Connect {platformLabels[platform]}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
