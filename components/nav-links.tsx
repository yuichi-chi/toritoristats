"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Home" },
  { href: "/leaderboard", label: "Leaderboards" },
  { href: "/teams", label: "Teams" },
  { href: "/stats", label: "Stats" },
  { href: "/auction", label: "Auction" },
  { href: "/orders", label: "Orders" },
  { href: "/about", label: "About" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="flex min-w-0 flex-1 flex-wrap gap-1 text-sm">
      {links.map((link) => {
        const active = link.href === "/" ? path === "/" : path.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`shrink-0 rounded-full px-3 py-1.5 ${active ? "bg-white/10 text-white" : "text-stone-400 hover:bg-white/5 hover:text-white"}`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
