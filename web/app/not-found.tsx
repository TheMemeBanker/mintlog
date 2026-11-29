import Link from "next/link";
import { Header, Footer } from "@/components/Chrome";
export default function NotFound() {
  return (
    <div className="wrap">
      <Header />
      <section className="sec" style={{ minHeight: "40vh" }}>
        <span className="lab">404</span>
        <h1 style={{ margin: "8px 0 10px", fontSize: 32, letterSpacing: "-.02em" }}>Not on the tape.</h1>
        <p style={{ color: "var(--body)", maxWidth: "52ch" }}>That page does not exist. Token pages live at <code className="mono">/t/?m=&lt;mint&gt;</code> and creator pages at <code className="mono">/c/?w=&lt;wallet&gt;</code>, or paste an address into the search box.</p>
        <Link href="/" className="btn" style={{ marginTop: 12 }}>Back to the tape</Link>
      </section>
      <Footer />
    </div>
  );
}
