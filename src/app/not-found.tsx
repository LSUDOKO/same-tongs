import Link from "next/link";
import { Brand } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="lights lost" data-lights="off">
      <Brand />
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized art */}
      <img src="/art/pinch-worried.webp" alt="" />
      <h1>No route to this page</h1>
      <p>The link may be old, or a letter may be missing.</p>
      <div className="row"><Link className="btn solid" href="/">Go to the front page</Link><Link className="btn glass" href="/kitchen">Open the sample cafe</Link></div>
    </main>
  );
}
