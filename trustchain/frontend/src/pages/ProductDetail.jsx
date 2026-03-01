import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useWallet } from "../context/WalletContext";
import { listingsApi } from "../services/api";
import EscrowModal from "../components/EscrowModal";

export default function ProductDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isConnected } = useWallet();
    const [listing, setListing] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showEscrow, setShowEscrow] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                // Try fetching by ID; fallback to fetching all and filtering
                const all = await listingsApi.getAll();
                const found = all.find((l) => String(l.id) === String(id));
                if (found) setListing(found);
                else toast.error("Listing not found");
            } catch { toast.error("Failed to load listing"); }
            finally { setLoading(false); }
        })();
    }, [id]);

    if (loading) {
        return (
            <div className="page" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 400 }}>
                <div style={{ width: 28, height: 28, border: "2px solid var(--color-border)", borderTopColor: "var(--color-accent)", borderRadius: 99, animation: "spin 0.8s linear infinite" }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
            </div>
        );
    }

    if (!listing) {
        return (
            <div className="page" style={{ textAlign: "center" }}>
                <p style={{ fontSize: 48, marginBottom: 12, opacity: 0.3 }}>🔍</p>
                <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Listing not found</h2>
                <button className="btn btn-secondary" onClick={() => navigate("/marketplace")}>← Back to Marketplace</button>
            </div>
        );
    }

    return (
        <div className="page" style={{ maxWidth: 900 }}>
            {/* Back */}
            <button onClick={() => navigate("/marketplace")} style={{ background: "none", border: "none", color: "var(--color-text-dim)", cursor: "pointer", fontSize: 14, marginBottom: 24, padding: 0 }}>
                ← Back to Marketplace
            </button>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, alignItems: "start" }}>
                {/* Image */}
                <div className="card" style={{ overflow: "hidden", padding: 0 }}>
                    <img
                        src={listing.imageUrl || "https://images.unsplash.com/photo-1557683316-973673baf926?w=600"}
                        alt={listing.title}
                        style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", display: "block" }}
                        onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1557683316-973673baf926?w=600"; }}
                    />
                </div>

                {/* Details */}
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8, letterSpacing: "-0.01em" }}>{listing.title}</h1>

                    <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 20 }}>
                        <span style={{ fontSize: 32, fontWeight: 800, color: "var(--color-accent)" }}>{listing.price}</span>
                        <span style={{ fontSize: 14, color: "var(--color-text-dim)" }}>ALGO</span>
                    </div>

                    <div className="card" style={{ padding: 20, marginBottom: 20 }}>
                        <p className="label">Description</p>
                        <p style={{ fontSize: 14, color: "var(--color-text-dim)", lineHeight: 1.7 }}>
                            {listing.description || "No description provided."}
                        </p>
                    </div>

                    {listing.seller && (
                        <div className="card" style={{ padding: 16, marginBottom: 20 }}>
                            <p className="label">Seller</p>
                            <p style={{ fontSize: 13, fontFamily: "monospace", color: "var(--color-text)", wordBreak: "break-all" }}>
                                {listing.seller}
                            </p>
                        </div>
                    )}

                    <div className="card" style={{ padding: 16, marginBottom: 24, background: "var(--color-accent-muted)", borderColor: "rgba(34,211,142,0.15)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--color-accent)", fontSize: 13 }}>
                            🔒 <span>This purchase is protected by on-chain escrow. Funds are locked until you confirm delivery.</span>
                        </div>
                    </div>

                    <button
                        className="btn btn-primary btn-lg"
                        style={{ width: "100%" }}
                        onClick={() => {
                            if (!isConnected) return toast.error("Connect your wallet first!");
                            setShowEscrow(true);
                        }}
                    >
                        🔒 Buy via Escrow — {listing.price} ALGO
                    </button>
                </div>
            </div>

            <AnimatePresence>
                {showEscrow && <EscrowModal listing={listing} onClose={() => setShowEscrow(false)} />}
            </AnimatePresence>
        </div>
    );
}
