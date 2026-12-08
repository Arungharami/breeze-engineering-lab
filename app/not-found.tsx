import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p><Link href="/">Go to the product overview</Link> or <Link href="/mission">Mission control</Link></p>
    </>
  );
}
