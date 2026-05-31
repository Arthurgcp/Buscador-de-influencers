import { platformsForPhaseOne } from "@/lib/domain/content";

export default function AccountsPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Accounts</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {platformsForPhaseOne.map((platform) => (
          <div key={platform} className="rounded border bg-white p-4">
            <h2 className="font-medium capitalize">{platform}</h2>
            <p className="mt-1 text-sm text-zinc-600">Not connected</p>
            <button className="mt-3 rounded bg-zinc-950 px-3 py-2 text-sm text-white">
              Connect
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
