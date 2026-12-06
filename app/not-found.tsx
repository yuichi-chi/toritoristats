import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-bold">Not found</h1>
      <p className="mt-2 text-sm text-stone-400">That player or item is not available.</p>
      <Link href="/" className="mt-4 inline-block text-sm text-orange-200 hover:underline">
        Back home
      </Link>
    </div>
  );
}
