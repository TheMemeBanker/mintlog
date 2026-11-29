import { Header, Footer } from "@/components/Chrome";
export const metadata = { title: "About" };
export default function About() {
  return (
    <div className="wrap">
      <Header />
      <section className="sec" style={{ maxWidth: 760 }}>
        <h2 style={{ marginTop: 0 }}>What this is</h2>
        <p style={{ color: "var(--body)" }}>MINTLOG listens to Solana launchpads around the clock and writes down every new token the moment it is created: mint, name, creator wallet, the dev's first buy, metadata and socials. From there it follows each one through the market, price, liquidity, volume, holders, and logs when it migrates off the bonding curve to a real pool, or when it dies.</p>
        <h2>Where the numbers come from</h2>
        <ul style={{ color: "var(--body)", lineHeight: 1.8 }}>
          <li><b>Launch and migration events</b>: the pump.fun program, streamed live through PumpPortal.</li>
          <li><b>Price, liquidity, volume</b>: DexScreener, swept every ten minutes for young tokens and hourly for everything that migrated.</li>
          <li><b>Holders, supply, authorities</b>: read directly from Solana RPC for tokens that migrate or pass $50k.</li>
          <li><b>Creator history</b>: our own log, so it only knows launches since the log began.</li>
        </ul>
        <h2>What it is not</h2>
        <p style={{ color: "var(--body)" }}>Not a wallet, not a broker, not advice. MINTLOG never asks for keys and never holds funds. Every figure is computed from logged data; nothing is typed in by hand. The snapshot time in the footer tells you how fresh the page is.</p>
      </section>
      <Footer />
    </div>
  );
}
