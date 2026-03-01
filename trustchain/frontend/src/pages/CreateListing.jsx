import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useWallet } from "../context/WalletContext";
import { listingsApi } from "../services/api";

export default function CreateListing() {
    const { address, isConnected } = useWallet();
    const navigate = useNavigate();
    const [form, setForm] = useState({ title: "", description: "", price: "", imageUrl: "" });
    const [submitting, setSubmitting] = useState(false);

    function handleChange(e) {
        setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!isConnected) return toast.error("Connect your wallet first!");
        if (!form.title || !form.price) return toast.error("Title and price are required");
        setSubmitting(true);
        try {
            await listingsApi.create({ ...form, price: parseFloat(form.price), seller: address });
            toast.success("Listing created!");
            navigate("/marketplace");
        } catch (err) { toast.error(err.message || "Failed"); }
        finally { setSubmitting(false); }
    }

    return (
        <div className="page" style={{ maxWidth: 560 }}>
            <div style={{ marginBottom: 28 }}>
                <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 4 }}>Sell an Item</h1>
                <p style={{ color: "var(--color-text-dim)", fontSize: 14 }}>List your item. Payments secured via on-chain escrow.</p>
            </div>

            <form className="card" style={{ padding: 24 }} onSubmit={handleSubmit}>
                <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                    <div>
                        <label className="label">Item Title *</label>
                        <input className="input" name="title" value={form.title} onChange={handleChange} placeholder="e.g., Data Structures Textbook" required />
                    </div>
                    <div>
                        <label className="label">Description</label>
                        <textarea className="input" name="description" value={form.description} onChange={handleChange} placeholder="Describe condition, edition…" rows={3} style={{ resize: "vertical" }} />
                    </div>
                    <div>
                        <label className="label">Price (ALGO) *</label>
                        <input className="input" name="price" type="number" step="0.1" min="0.1" value={form.price} onChange={handleChange} placeholder="e.g., 5.0" required />
                    </div>
                    <div>
                        <label className="label">Image URL</label>
                        <input className="input" name="imageUrl" type="url" value={form.imageUrl} onChange={handleChange} placeholder="https://…" />
                    </div>

                    {form.imageUrl && (
                        <img src={form.imageUrl} alt="Preview" style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 12, border: "1px solid var(--color-border)" }} onError={(e) => e.target.style.display = "none"} />
                    )}

                    {isConnected && (
                        <div style={{ padding: 12, borderRadius: 10, background: "var(--color-accent-muted)", border: "1px solid rgba(34,211,142,0.1)", fontSize: 12, fontFamily: "monospace", color: "var(--color-accent)", wordBreak: "break-all" }}>
                            Seller: {address}
                        </div>
                    )}

                    <button type="submit" className="btn btn-primary btn-lg" disabled={submitting || !isConnected} style={{ width: "100%" }}>
                        {!isConnected ? "Connect Wallet to List" : submitting ? "Creating…" : "📝 Create Listing"}
                    </button>
                </div>
            </form>
        </div>
    );
}
