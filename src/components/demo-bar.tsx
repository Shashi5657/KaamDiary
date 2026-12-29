import Link from "next/link";

/** Shown on top of every page of the demo. */
export function DemoBar() {
  return (
    <aside aria-label="Demo" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 bg-sun px-4 py-2 text-sm leading-6 text-shell">
      <p>
        <strong className="font-semibold">This is a demo.</strong> It ends after a day.
      </p>
      <Link href="/sign-up" className="font-semibold underline underline-offset-2 focus-visible:outline-shell">
        Create an account
      </Link>
    </aside>
  );
}
