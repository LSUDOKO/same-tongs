import Link from "next/link";

/** Two arms, one hinge: a pair of tongs that is also an S-shaped route. */
export function Mark(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" {...props}>
      <rect width="64" height="64" rx="18" fill="#1d1230" />
      <path d="M31 17C28 30 23 39 16 49M33 17c3 13 8 22 15 32" fill="none" stroke="#fff3d6" strokeWidth="7" strokeLinecap="round" />
      <circle cx="32" cy="16" r="9.5" fill="#d7ff3e" />
      <circle cx="16" cy="49" r="4.6" fill="#d7ff3e" />
      <circle cx="48" cy="49" r="4.6" fill="#d7ff3e" />
    </svg>
  );
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link className="brand" href={href}>
      <Mark />
      Same Tongs
    </Link>
  );
}
