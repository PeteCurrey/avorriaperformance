import Link from "next/link";

export default function EngineerNotFound() {
  return (
    <main className="px-5 py-16 sm:px-8">
      <h1 className="font-display text-3xl">We can't find that</h1>
      <p className="mt-3 text-muted">It may have been removed, or it isn't on your list.</p>
      <Link href="/engineer" className="btn btn-primary mt-6">Back to Today</Link>
    </main>
  );
}
