"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="card" role="alert">
      <h1>This page hit an error</h1>
      <p className="lead">Your saved workspace is not affected: it stays in this browser. Try again, or go to Data &amp; privacy to download a backup.</p>
      <p className="mono small muted">{error.message}{error.digest ? ` (ref ${error.digest})` : ""}</p>
      <div className="btn-row" style={{ marginTop: "0.75rem" }}>
        <button className="btn btn-primary" onClick={reset}>Try again</button>
        <Link className="btn" href="/data">Data &amp; privacy</Link>
        <Link className="btn" href="/mission">Mission control</Link>
      </div>
    </section>
  );
}
