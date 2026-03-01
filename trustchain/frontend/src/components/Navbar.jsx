import { NavLink } from "react-router-dom";
import { useWallet } from "../context/WalletContext";

export default function Navbar() {
    const { shortAddress, isConnecting, connect, disconnect, isConnected } = useWallet();

    return (
        <nav style={{ position: "sticky", top: 0, zIndex: 50, background: "rgba(10,14,26,0.85)", backdropFilter: "blur(16px)", borderBottom: "1px solid var(--color-border)" }}>
            <div style={{ maxWidth: 1120, margin: "0 auto", padding: "0 32px", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                {/* Brand */}
                <NavLink to="/" style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none", color: "var(--color-text)" }}>
                    <span style={{ fontSize: 20, fontWeight: 800 }}>Trust<span style={{ color: "var(--color-accent)" }}>Chain</span></span>
                </NavLink>

                {/* Links */}
                <div style={{ display: "flex", gap: 4 }}>
                    {[
                        { to: "/", label: "Home", end: true },
                        { to: "/marketplace", label: "Marketplace" },
                        { to: "/create", label: "Sell" },
                        { to: "/orders", label: "Orders" },
                    ].map((l) => (
                        <NavLink
                            key={l.to}
                            to={l.to}
                            end={l.end}
                            style={({ isActive }) => ({
                                padding: "6px 14px",
                                borderRadius: 8,
                                fontSize: 14,
                                fontWeight: 500,
                                textDecoration: "none",
                                color: isActive ? "var(--color-accent)" : "var(--color-text-dim)",
                                background: isActive ? "var(--color-accent-soft)" : "transparent",
                            })}
                        >
                            {l.label}
                        </NavLink>
                    ))}
                </div>

                {/* Wallet */}
                {isConnected ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ padding: "5px 12px", borderRadius: 99, background: "var(--color-accent-soft)", border: "1px solid rgba(34,211,142,0.2)", fontSize: 12, fontFamily: "monospace", color: "var(--color-accent)" }}>
                            ● {shortAddress}
                        </span>
                        <button onClick={disconnect} className="btn btn-secondary btn-sm">Disconnect</button>
                    </div>
                ) : (
                    <button onClick={connect} disabled={isConnecting} className="btn btn-primary">
                        {isConnecting ? "Connecting…" : "Connect Wallet"}
                    </button>
                )}
            </div>
        </nav>
    );
}
