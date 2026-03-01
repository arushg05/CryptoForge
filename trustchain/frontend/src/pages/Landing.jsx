import { useNavigate } from "react-router-dom";
import { useWallet } from "../context/WalletContext";

export default function Landing() {
    const { isConnected, connect } = useWallet();
    const navigate = useNavigate();

    return (
        <div>
            {/* Hero */}
            <section style={{ padding: "80px 32px", textAlign: "center", position: "relative", overflow: "hidden" }}>
                {/* Subtle gradient */}
                <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 60% 50% at 50% 0%, rgba(34,211,142,0.06) 0%, transparent 70%)", pointerEvents: "none" }} />

                <div style={{ position: "relative", maxWidth: 680, margin: "0 auto" }}>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 16px", borderRadius: 99, background: "var(--color-accent-soft)", border: "1px solid rgba(34,211,142,0.15)", fontSize: 12, fontWeight: 500, color: "var(--color-accent)", marginBottom: 28 }}>
                        <span style={{ width: 6, height: 6, borderRadius: 99, background: "var(--color-accent)", display: "inline-block" }} />
                        Built on Algorand TestNet
                    </div>

                    <h1 style={{ fontSize: 52, fontWeight: 800, lineHeight: 1.1, marginBottom: 20, letterSpacing: "-0.02em" }}>
                        Trustless{" "}
                        <span style={{ background: "linear-gradient(135deg, #22d38e, #4f8ff7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                            Campus Commerce
                        </span>
                    </h1>

                    <p style={{ fontSize: 17, color: "var(--color-text-dim)", maxWidth: 480, margin: "0 auto 32px", lineHeight: 1.7 }}>
                        Buy and sell with confidence. On-chain escrow protects every
                        transaction — funds only release when both parties agree.
                    </p>

                    <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
                        <button className="btn btn-primary btn-lg" onClick={isConnected ? () => navigate("/marketplace") : connect}>
                            {isConnected ? "Browse Marketplace →" : "Connect Wallet"}
                        </button>
                        <button className="btn btn-secondary btn-lg" onClick={() => navigate("/marketplace")}>
                            Explore Items
                        </button>
                    </div>

                    {/* Stats */}
                    <div style={{ display: "flex", justifyContent: "center", gap: 48, marginTop: 56 }}>
                        {[
                            { val: "~0.001", label: "ALGO per txn" },
                            { val: "3.3s", label: "Finality" },
                            { val: "100%", label: "On-chain" },
                        ].map((s) => (
                            <div key={s.label} style={{ textAlign: "center" }}>
                                <p style={{ fontSize: 24, fontWeight: 700, color: "var(--color-accent)" }}>{s.val}</p>
                                <p style={{ fontSize: 11, color: "var(--color-text-faint)", marginTop: 4 }}>{s.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Features */}
            <section style={{ borderTop: "1px solid var(--color-border)", padding: "72px 32px" }}>
                <div style={{ maxWidth: 960, margin: "0 auto" }}>
                    <div style={{ textAlign: "center", marginBottom: 48 }}>
                        <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--color-accent)", marginBottom: 8 }}>Why TrustChain</p>
                        <h2 style={{ fontSize: 30, fontWeight: 700 }}>Commerce without compromise</h2>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20 }}>
                        {[
                            { icon: "🔒", title: "Secure Escrow", desc: "Funds locked in a smart contract until buyer confirms delivery. No trust required." },
                            { icon: "⚡", title: "Atomic Settlement", desc: "Payment and state update happen together — or not at all. No partial failures." },
                            { icon: "💎", title: "Near-Zero Fees", desc: "Algorand's ~0.001 ALGO fees and 3.3s finality make every transaction nearly free." },
                        ].map((f, i) => (
                            <div key={i} className="card" style={{ padding: 24 }}>
                                <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--color-accent-soft)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, marginBottom: 16 }}>{f.icon}</div>
                                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{f.title}</h3>
                                <p style={{ fontSize: 13, color: "var(--color-text-dim)", lineHeight: 1.6 }}>{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* How it works */}
            <section style={{ borderTop: "1px solid var(--color-border)", padding: "72px 32px" }}>
                <div style={{ maxWidth: 800, margin: "0 auto" }}>
                    <div style={{ textAlign: "center", marginBottom: 48 }}>
                        <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--color-accent)", marginBottom: 8 }}>How It Works</p>
                        <h2 style={{ fontSize: 30, fontWeight: 700 }}>Four simple steps</h2>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24, textAlign: "center" }}>
                        {[
                            { n: "01", title: "List Item", desc: "Seller posts with price in ALGO", icon: "📝" },
                            { n: "02", title: "Lock Funds", desc: "Buyer locks payment in escrow", icon: "🔒" },
                            { n: "03", title: "Deliver", desc: "Seller ships item", icon: "📦" },
                            { n: "04", title: "Release", desc: "Buyer confirms, funds released", icon: "✅" },
                        ].map((s, i) => (
                            <div key={i}>
                                <div style={{ width: 52, height: 52, borderRadius: 14, background: "var(--color-surface)", border: "1px solid var(--color-border)", margin: "0 auto 12px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{s.icon}</div>
                                <p style={{ fontSize: 11, fontWeight: 700, color: "var(--color-accent)", marginBottom: 4 }}>{s.n}</p>
                                <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{s.title}</h3>
                                <p style={{ fontSize: 12, color: "var(--color-text-dim)" }}>{s.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section style={{ borderTop: "1px solid var(--color-border)", padding: "72px 32px" }}>
                <div style={{ maxWidth: 520, margin: "0 auto", textAlign: "center" }}>
                    <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 12 }}>Ready to trade securely?</h2>
                    <p style={{ color: "var(--color-text-dim)", marginBottom: 28 }}>Connect your Pera Wallet and start buying or selling with escrow protection.</p>
                    <button className="btn btn-primary btn-lg" onClick={isConnected ? () => navigate("/marketplace") : connect}>
                        {isConnected ? "Go to Marketplace →" : "Connect Wallet & Start"}
                    </button>
                </div>
            </section>
        </div>
    );
}
