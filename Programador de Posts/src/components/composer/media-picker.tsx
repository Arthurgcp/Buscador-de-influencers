export function MediaPicker() {
  return (
    <div className="rounded border bg-white p-4">
      <label className="block text-sm font-medium" htmlFor="media">
        Media
      </label>
      <input id="media" className="mt-2 block w-full text-sm" type="file" multiple />
    </div>
  );
}
