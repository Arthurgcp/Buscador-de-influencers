export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <section>
      <h1 className="text-2xl font-semibold">Post {id}</h1>
      <div className="mt-4 rounded border bg-white p-6 text-sm text-zinc-600">
        Platform status details will appear here.
      </div>
    </section>
  );
}
