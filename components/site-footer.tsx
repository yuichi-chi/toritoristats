import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 py-8 text-center text-xs text-stone-500">
      <p>Unofficial fan site. Not affiliated with ToritoriSMP, its staff, or Mojang Studios.</p>
      <p className="mt-1">
        Numbers come from the{" "}
        <a className="text-stone-300 underline decoration-white/20 hover:text-orange-200" href="https://api.toritorismp.net/swagger-ui/index.html">
          public API
        </a>
        .{" "}
        <Link href="/about" className="text-stone-300 underline decoration-white/20 hover:text-orange-200">
          About the data
        </Link>
      </p>
    </footer>
  );
}
