import { useNavigate } from "react-router-dom";

export default function ProductCard({ listing, onBuy }) {
    const navigate = useNavigate();

    return (
        <div
            className="card"
            style={{ overflow: "hidden", display: "flex", flexDirection: "column", cursor: "pointer" }}
            onClick={() => navigate(`/product/${listing.id}`)}
        >
            {/* Image */}
            <div style={{ position: "relative", aspectRatio: "4/3", overflow: "hidden", background: "var(--color-surface-2)" }}>
                <img
                    src={listing.imageUrl || "https://images.unsplash.com/photo-1557683316-973673baf926?w=400"}
                    alt={listing.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1557683316-973673baf926?w=400"; }}
                />
                <span style={{ position: "absolute", top: 10, right: 10, padding: "4px 10px", borderRadius: 99, background: "rgba(10,14,26,0.85)", border: "1px solid var(--color-border)", fontSize: 12, fontWeight: 700, color: "var(--color-accent)" }}>
                    {listing.price} ALGO
                </span>
            </div>

            {/* Body */}
            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700 }}>{listing.title}</h3>
                <p style={{ fontSize: 13, color: "var(--color-text-dim)", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {listing.description}
                </p>

                {listing.seller && (
                    <p style={{ fontSize: 11, color: "var(--color-text-faint)", fontFamily: "monospace", marginTop: 4 }}>
                        {listing.seller.slice(0, 6)}…{listing.seller.slice(-4)}
                    </p>
                )}

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 12, marginTop: "auto", borderTop: "1px solid var(--color-border)" }}>
                    <span style={{ fontSize: 18, fontWeight: 800, color: "var(--color-accent)" }}>
                        {listing.price} <span style={{ fontSize: 11, fontWeight: 500, color: "var(--color-text-dim)" }}>ALGO</span>
                    </span>
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={(e) => { e.stopPropagation(); onBuy?.(listing); }}
                    >
                        🔒 Buy Escrow
                    </button>
                </div>
            </div>
        </div>
    );
}
