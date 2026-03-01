const STEPS = [
    { label: "Created", icon: "📝", desc: "Escrow contract deployed" },
    { label: "Funded", icon: "💰", desc: "Buyer locked funds" },
    { label: "Delivered", icon: "📦", desc: "Seller shipped item" },
    { label: "Completed", icon: "✅", desc: "Funds released to seller" },
];

export default function StatusTimeline({ currentStatus = 0 }) {
    return (
        <div style={{ display: "flex", flexDirection: "column" }}>
            {STEPS.map((step, i) => {
                const done = currentStatus > i;
                const active = currentStatus === i;

                return (
                    <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 12, position: "relative" }}>
                        {/* Line */}
                        {i < STEPS.length - 1 && (
                            <div style={{ position: "absolute", left: 17, top: 36, width: 2, height: "100%", background: done ? "rgba(34,211,142,0.4)" : "var(--color-border)" }} />
                        )}
                        {/* Dot */}
                        <div style={{
                            position: "relative", zIndex: 1, width: 36, height: 36, borderRadius: 99, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0,
                            border: `2px solid ${done || active ? "var(--color-accent)" : "var(--color-border)"}`,
                            background: done ? "rgba(34,211,142,0.15)" : active ? "rgba(34,211,142,0.1)" : "var(--color-surface)",
                        }}>
                            {done ? "✓" : step.icon}
                        </div>
                        {/* Text */}
                        <div style={{ paddingBottom: 20, paddingTop: 4 }}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: done || active ? "var(--color-text)" : "var(--color-text-faint)" }}>
                                {step.label}
                                {active && <span style={{ fontSize: 11, color: "var(--color-accent)", marginLeft: 8, fontWeight: 400 }}>● Current</span>}
                            </p>
                            <p style={{ fontSize: 11, color: "var(--color-text-dim)", marginTop: 2 }}>{step.desc}</p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
