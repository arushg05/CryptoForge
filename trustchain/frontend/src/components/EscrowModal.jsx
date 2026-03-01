import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useWallet } from "../context/WalletContext";
import { algorandApi, ordersApi } from "../services/api";

export default function EscrowModal({ listing, onClose }) {
    const { address, signTransactions, isConnected } = useWallet();
    const [step, setStep] = useState(1);
    const [appId, setAppId] = useState("");
    const [txResult, setTxResult] = useState(null);
    const [processing, setProcessing] = useState(false);

    async function handleCreate() {
        if (!isConnected) return toast.error("Connect wallet first!");
        setProcessing(true);
        const tid = toast.loading("Creating escrow…");
        try {
            const { txn } = await algorandApi.createEscrow(listing.seller || address, listing.price);
            const signed = await signTransactions([{ txn }]);
            const b64 = signed.map((s) => typeof s === "string" ? s : btoa(String.fromCharCode(...new Uint8Array(s))));
            const result = await algorandApi.submitTxns(b64);
            setTxResult(result);
            toast.success("Escrow created!", { id: tid });
            setStep(2);
        } catch (err) { toast.error(err.message || "Failed", { id: tid }); }
        finally { setProcessing(false); }
    }

    async function handleFund() {
        if (!appId) return toast.error("Enter App ID");
        setProcessing(true);
        const tid = toast.loading("Funding escrow…");
        try {
            const { txns } = await algorandApi.buildFundTxns(address, parseInt(appId), listing.price);
            toast.loading("Sign in Pera Wallet…", { id: tid });
            const signed = await signTransactions(txns);
            const b64 = signed.map((s) => typeof s === "string" ? s : btoa(String.fromCharCode(...new Uint8Array(s))));
            const result = await algorandApi.submitTxns(b64);
            await ordersApi.create({ listingId: listing.id, listingTitle: listing.title, price: listing.price, buyer: address, seller: listing.seller || "", appId: parseInt(appId) });
            const orders = await ordersApi.getAll({ buyer: address });
            if (orders.length) await ordersApi.updateStatus(orders[0].id, 1);
            setTxResult(result);
            setStep(3);
            toast.success("Escrow funded! 🔒", { id: tid });
        } catch (err) { toast.error(err.message || "Failed", { id: tid }); }
        finally { setProcessing(false); }
    }

    const overlay = { position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" };
    const modal = { width: "100%", maxWidth: 440, borderRadius: 16, background: "var(--color-surface)", border: "1px solid var(--color-border)", overflow: "hidden" };

    return (
        <motion.div style={overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
            <motion.div style={modal} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--color-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h2 style={{ fontSize: 16, fontWeight: 700 }}>🔒 Escrow Checkout</h2>
                    <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--color-text-faint)", cursor: "pointer", fontSize: 16 }}>✕</button>
                </div>

                <div style={{ padding: 20 }}>
                    {/* Step 1: Review */}
                    {step === 1 && (
                        <div>
                            <div className="card" style={{ padding: 12, display: "flex", gap: 12, marginBottom: 16 }}>
                                {listing.imageUrl && <img src={listing.imageUrl} alt="" style={{ width: 56, height: 56, borderRadius: 8, objectFit: "cover" }} />}
                                <div>
                                    <h3 style={{ fontSize: 14, fontWeight: 700 }}>{listing.title}</h3>
                                    <p style={{ fontSize: 12, color: "var(--color-text-dim)", marginTop: 2 }}>{listing.description?.slice(0, 60)}</p>
                                </div>
                            </div>

                            <div style={{ padding: 12, borderRadius: 10, background: "var(--color-accent-muted)", border: "1px solid rgba(34,211,142,0.1)", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                                <span style={{ fontSize: 13, color: "var(--color-text-dim)" }}>Total</span>
                                <span style={{ fontSize: 20, fontWeight: 800, color: "var(--color-accent)" }}>{listing.price} <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-dim)" }}>ALGO</span></span>
                            </div>

                            <div style={{ marginBottom: 20 }}>
                                {["Smart contract created on Algorand", "You lock funds via atomic transaction", "Seller delivers, you confirm → funds released"].map((t, i) => (
                                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--color-text-dim)", marginBottom: 6 }}>
                                        <span style={{ width: 20, height: 20, borderRadius: 99, background: "rgba(34,211,142,0.1)", color: "var(--color-accent)", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</span>{t}
                                    </div>
                                ))}
                            </div>

                            <div style={{ display: "flex", gap: 10 }}>
                                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
                                <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleCreate} disabled={processing}>{processing ? "Creating…" : "Create Escrow"}</button>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Fund */}
                    {step === 2 && (
                        <div>
                            <div style={{ padding: 12, borderRadius: 10, background: "var(--color-accent-muted)", border: "1px solid rgba(34,211,142,0.1)", fontSize: 13, color: "var(--color-accent)", marginBottom: 16 }}>
                                ✅ Escrow created!{" "}
                                {txResult && <a href={txResult.explorerUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-blue)", fontSize: 12 }}>View →</a>}
                            </div>
                            <div style={{ marginBottom: 16 }}>
                                <label className="label">App ID</label>
                                <input className="input" type="number" value={appId} onChange={(e) => setAppId(e.target.value)} placeholder="From explorer…" />
                            </div>
                            <div style={{ display: "flex", gap: 10 }}>
                                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
                                <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleFund} disabled={processing || !appId}>{processing ? "Processing…" : "🔒 Fund Escrow"}</button>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Done */}
                    {step === 3 && (
                        <div style={{ textAlign: "center", padding: "16px 0" }}>
                            <p style={{ fontSize: 40, marginBottom: 12 }}>🎉</p>
                            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Escrow Funded!</h3>
                            <p style={{ fontSize: 13, color: "var(--color-text-dim)", marginBottom: 20 }}>{listing.price} ALGO locked in the escrow contract.</p>
                            {txResult && <a href={txResult.explorerUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-blue)", fontSize: 13, display: "block", marginBottom: 16 }}>View on Explorer →</a>}
                            <button className="btn btn-primary" style={{ width: "100%" }} onClick={onClose}>Go to Orders →</button>
                        </div>
                    )}
                </div>
            </motion.div>
        </motion.div>
    );
}
