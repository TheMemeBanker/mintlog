"use client";
import Link from "next/link";
import { Header, Footer } from "@/components/Chrome";
import { ago, nfmt, short, sol, useData, type Creators } from "@/lib/data";

export default function CreatorsPage() {
  const { data: c } = useData<Creators>("creators.json");
  const now = Math.floor(Date.now() / 1000);
  return (
    <div className="wrap">
      <Header />
      <div className="grid2">
        <section className="sec">
          <div className="sec-h"><h2>Serial launchers · 7d</h2><span className="lab">wallets by launch count</span></div>
          <div className="tbl"><table><thead><tr><th>Wallet</th><th className="num">Launches</th><th className="num">Migrated</th><th className="num">SOL spent</th><th className="num">Last</th></tr></thead><tbody>
            {(c?.serial ?? []).map((r) => <tr key={r.wallet}><td><Link href={`/c/?w=${r.wallet}`} className="mono">{short(r.wallet, 6)}</Link></td><td className="num">{nfmt(r.launches7d)}</td><td className="num">{nfmt(r.migrated7d)}</td><td className="num">{sol(r.sol7d)}</td><td className="num">{ago(r.last, now)}</td></tr>)}
          </tbody></table></div>
        </section>
        <section className="sec">
          <div className="sec-h"><h2>Creators who migrate</h2><span className="lab">all time, by migrations</span></div>
          <div className="tbl"><table><thead><tr><th>Wallet</th><th className="num">Migrations</th><th className="num">Launches</th><th className="num">Hit rate</th><th className="num">Since</th></tr></thead><tbody>
            {(c?.winners ?? []).map((r) => <tr key={r.wallet}><td><Link href={`/c/?w=${r.wallet}`} className="mono">{short(r.wallet, 6)}</Link></td><td className="num" style={{ color: "var(--amber)" }}>{nfmt(r.migrations)}</td><td className="num">{nfmt(r.launches)}</td><td className="num">{r.launches ? `${((100 * r.migrations) / r.launches).toFixed(0)}%` : "—"}</td><td className="num">{ago(r.first_seen, now)}</td></tr>)}
          </tbody></table></div>
        </section>
      </div>
      {c?.networks && c.networks.length > 0 && (
        <section className="sec">
          <div className="sec-h"><h2>Funding networks</h2><span className="lab">one wallet that seeded two or more creator wallets (traced on-chain)</span></div>
          <div className="tbl"><table><thead><tr><th>Funder</th><th className="num">Creators</th><th className="num">Launches</th><th className="num">Migrated</th><th className="num">SOL out</th><th className="num">First seen</th></tr></thead><tbody>
            {c.networks.map((n) => <tr key={n.funder}><td><a href={`https://solscan.io/account/${n.funder}`} target="_blank" rel="noopener noreferrer" className="mono">{short(n.funder, 6)}</a></td><td className="num">{nfmt(n.creators)}</td><td className="num">{nfmt(n.launches)}</td><td className="num">{nfmt(n.migrations)}</td><td className="num">{sol(n.sol)}</td><td className="num">{ago(n.first_funded, now)}</td></tr>)}
          </tbody></table></div>
        </section>
      )}
      <Footer generated={c?.generated} />
    </div>
  );
}
