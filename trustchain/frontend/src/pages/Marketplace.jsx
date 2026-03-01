import { useState, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useWallet } from "../context/WalletContext";
import { listingsApi } from "../services/api";
import ProductCard from "../components/ProductCard";
import EscrowModal from "../components/EscrowModal";

export default function Marketplace() {
    const { isConnected } = useWallet();
    const [listings, setListings] = useState([]);
    const [search, setSearch] = useState("");
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [loading, setLoading] = useState(true);
    const [selectedListing, setSelectedListing] = useState(null);

    useEffect(() => { fetchListings(); }, []);

    async function fetchListings() {
        setLoading(true);
        try {
            const params = {};
            if (search) params.search = search;
            if (minPrice) params.minPrice = minPrice;
            if (maxPrice) params.maxPrice = maxPrice;
            setListings(await listingsApi.getAll(params));
        } catch { toast.error("Failed to load listings"); }
        finally { setLoading(false); }
    }

    return (
        <div className="page">
            {/* Header */}
            <div style={{ marginBottom: 28 }}>
                <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 4 }}>Marketplace</h1>
                <p style={{ color: "var(--color-text-dim)", fontSize: 14 }}>Browse campus items. Every purchase is escrow-protected.</p>
            </div>

            {/* Filters */}
            <form
                className="card"
                style={{ padding: 16, marginBottom: 28, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}
                onSubmit={(e) => { e.preventDefault(); fetchListings(); }}
            >
                <div style={{ flex: 1, minWidth: 200 }}>
                    <label className="label">Search</label>
                    <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search listings…" />
                </div>
                <div style={{ width: 100 }}>
                    <label className="label">Min</label>
                    <input className="input" type="number" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="0" min="0" />
                </div>
                <div style={{ width: 100 }}>
                    <label className="label">Max</label>
                    <input className="input" type="number" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="∞" min="0" />
                </div>
                <button type="submit" className="btn btn-primary">Filter</button>
            </form>

            {/* Grid */}
            {loading ? (
                <div style={{ display: "flex", justifyContent: "center", padding: "80px 0" }}>
                    <div style={{ width: 28, height: 28, border: "2px solid var(--color-border)", borderTopColor: "var(--color-accent)", borderRadius: 99, animation: "spin 0.8s linear infinite" }} />
                    <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
                </div>
            ) : listings.length === 0 ? (
                <div style={{ textAlign: "center", padding: "80px 0" }}>
                    <p style={{ fontSize: 36, marginBottom: 8, opacity: 0.3 }}>📦</p>
                    <p style={{ color: "var(--color-text-dim)", fontWeight: 500 }}>No listings found</p>
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
                    {listings.map((item) => (
                        <ProductCard key={item.id} listing={item} onBuy={(l) => {
                            if (!isConnected) return toast.error("Connect your wallet first!");
                            setSelectedListing(l);
                        }} />
                    ))}
                </div>
            )}

            <AnimatePresence>
                {selectedListing && <EscrowModal listing={selectedListing} onClose={() => setSelectedListing(null)} />}
            </AnimatePresence>
        </div>
    );
}
