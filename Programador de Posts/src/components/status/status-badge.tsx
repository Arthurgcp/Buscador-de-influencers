import type { TargetStatus } from "@/lib/domain/content";

export function StatusBadge({ status }: { status: TargetStatus }) {
  return (
    <span className="rounded bg-zinc-100 px-2 py-1 text-xs font-medium">
      {status}
    </span>
  );
}
