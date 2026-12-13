import { Suspense } from "react";
import BookingFlow from "./BookingFlow";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6">
      <h1 className="mb-6 text-3xl font-bold">Book an appointment</h1>
      {/* BookingFlow reads today's date, so it must render per request, not at build time. */}
      <Suspense fallback={<p className="text-lg text-gray-700">Loading…</p>}>
        <BookingFlow />
      </Suspense>
    </main>
  );
}
