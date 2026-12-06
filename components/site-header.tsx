import Link from "next/link";
import { NavLinks } from "@/components/nav-links";
import { PlayerSearchForm } from "@/components/search-forms";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-black/55 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          <span className="gradient-title">Toritori Stats</span>
        </Link>
        <NavLinks />
        <div className="w-full sm:w-72">
          <PlayerSearchForm compact />
        </div>
      </div>
    </header>
  );
}
