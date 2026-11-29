"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lockup } from "./Brand";
import { Search } from "./Search";

const NAV = [["/", "Tape"], ["/launches/", "Launches"], ["/migrations/", "Migrations"], ["/trending/", "Trending"], ["/creators/", "Creators"], ["/analytics/", "Analytics"], ["/about/", "About"]] as const;

export function Header({ live }: { live?: string }) {
  const path = usePathname() ?? "/";
  return (
    <header className="hdr">
      <Link href="/" aria-label="MINTLOG home"><Lockup /></Link>
      <nav className="nav" aria-label="Primary">{NAV.map(([h, l]) => <Link key={h} href={h} className={path === h ? "cur" : undefined}>{l}</Link>)}</nav>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Search compact />
        <span className="live hide-sm"><i aria-hidden="true" /> {live ?? "LIVE · SOLANA"}</span>
      </div>
    </header>
  );
}
export function Footer({ generated }: { generated?: number | null }) {
  return (
    <footer className="foot">
      <Lockup size={12} />
      <span>every launch, logged</span>
      {generated ? <span>snapshot {new Date(generated * 1000).toISOString().replace("T", " ").slice(0, 16)} UTC</span> : null}
      <a href="https://github.com/TheMemeBanker/mintlog" target="_blank" rel="noopener noreferrer">source</a>
      <span style={{ flexBasis: "100%", fontSize: 11.5, lineHeight: 1.6, maxWidth: "90ch" }}>Data from the chain, PumpPortal and DexScreener, read as it happens and refreshed every few minutes. Nothing here is financial advice. MINTLOG never holds keys or funds.</span>
    </footer>
  );
}
