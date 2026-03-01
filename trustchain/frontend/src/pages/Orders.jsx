import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import { useWallet } from "../context/WalletContext";
import { ordersApi, algorandApi } from "../services/api";
import StatusTimeline from "../components/StatusTimeline";

const STATUS = { 0: "Created", 1: "Funded", 2: "Delivered", 3: "Completed", 4: "Refunded" };
const BADGE = { 0: "badge-created", 1: "badge-funded", 2: "badge-delivered", 3: "badge-completed", 4: "badge-refunded" };

export default function Orders() {
    const { address, isConnected, signTransactions } = useWallet();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actioning, setActioning] = useState(null);
    const [expandedId, setExpandedId] = useState(null);

    const fetchOrders = useCallback(async () => {
        setLoading(true);
        try { setOrders(await ordersApi.getAll()); } catch { toast.error("Failed to load orders"); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchOrders(); }, [fetchOrders]);

    async function handleAction(order, action) {
        if (!isConnected) return toast.error("Connect wallet first!");
        setActioning(order.id);
        const tid = toast.loading(`Processing ${action}…`);
        try {
            const { txn } = await algorandApi.buildActionTxn(address, order.appId, action);
            const signed = await signTransactions([{ txn }]);
            const b64 = signed.map((s) => typeof s === "string" ? s : btoa(String.fromCharCode(...new Uint8Array(s))));
            await algorandApi.submitTxns(b64);
            await ordersApi.updateStatus(order.id, action === "deliver" ? 2 : action === "confirm" ? 3 : 4);
            toast.success(`${action} successful!`, { id: tid });
            fetchOrders();
        } catch (err) { toast.error(err.message || "Failed", { id: tid }); }
        finally { setActioning(null); }
    }

    return (
        <div className="page" style={{ maxWidth: 860 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 28, flexWrap: "wrap", gap: 16 }}>
                <div>
                    <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 4 }}>Orders</h1>
                    <p style={{ color: "var(--color-text-dim)", fontSize: 14 }}>Track your escrow transactions on-chain.</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={fetchOrders}>🔄 Refresh</button>
            </div>

            {loading ? (
                <div style={{ display: "flex", justifyContent: "center", padding: "80px 0" }}>
                    <div style={{ width: 28, height: 28, border: "2px solid var(--color-border)", borderTopColor: "var(--color-accent)", borderRadius: 99, animation: "spin 0.8s linear infinite" }} />
                    <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
                </div>
            ) : orders.length === 0 ? (
                <div style={{ textAlign: "center", padding: "80px 0" }}>
                    <p style={{ fontSize: 36, marginBottom: 8, opacity: 0.3 }}>📋</p>
                    <p style={{ color: "var(--color-text-dim)", fontWeight: 500 }}>No orders yet</p>
                    <p style={{ fontSize: 12, color: "var(--color-text-faint)", marginTop: 4 }}>{isConnected ? "Orders appear after you buy or sell." : "Connect wallet to start."}</p>
                </div>
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {orders.map((order) => {
                        const isBuyer = address === order.buyer;
                        const isSeller = address === order.seller;
                        const open = expandedId === order.id;

                        return (
                            <div key={order.id} className="card" style={{ overflow: "hidden" }}>
                                <button style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: 20, cursor: "pointer", background: "none", border: "none", color: "inherit", textAlign: "left" }} onClick={() => setExpandedId(open ? null : order.id)}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                        <span style={{ fontSize: 18 }}>{order.status === 3 ? "✅" : order.status === 4 ? "↩️" : "📦"}</span>
                                        <div>
                                            <p style={{ fontSize: 14, fontWeight: 700 }}>{order.listingTitle || "Escrow Order"}</p>
                                            <p style={{ fontSize: 12, color: "var(--color-text-faint)" }}>{new Date(order.createdAt).toLocaleDateString()} · {order.price} ALGO</p>
                                        </div>
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                        <span className={`badge ${BADGE[order.status]}`}>{STATUS[order.status]}</span>
                                        <span style={{ color: "var(--color-text-faint)", transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "none" }}>▾</span>
                                    </div>
                                </button>

                                {open && (
                                    <div style={{ padding: "0 20px 20px", borderTop: "1px solid var(--color-border)", paddingTop: 20 }}>
                                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                                            <StatusTimeline currentStatus={order.status} />
                                            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                                {[
                                                    { l: "Price", v: `${order.price} ALGO`, accent: true },
                                                    { l: "Buyer", v: order.buyer ? `${order.buyer.slice(0, 8)}…${order.buyer.slice(-4)}` : "—", tag: isBuyer ? "You" : null },
                                                    { l: "Seller", v: order.seller ? `${order.seller.slice(0, 8)}…${order.seller.slice(-4)}` : "—", tag: isSeller ? "You" : null },
                                                    { l: "App ID", v: order.appId || "—", link: order.appId ? `https://testnet.explorer.perawallet.app/application/${order.appId}` : null },
                                                ].map((d) => (
                                                    <div key={d.l}>
                                                        <p className="label" style={{ marginBottom: 2 }}>{d.l}</p>
                                                        <p style={{ fontSize: 13, fontFamily: "monospace", color: d.accent ? "var(--color-accent)" : "var(--color-text)", fontWeight: d.accent ? 700 : 400 }}>
                                                            {d.link ? <a href={d.link} target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-blue)", textDecoration: "none" }}>{d.v} ↗</a> : d.v}
                                                            {d.tag && <span style={{ marginLeft: 8, fontSize: 11, color: "var(--color-accent)", background: "var(--color-accent-soft)", padding: "2px 8px", borderRadius: 99 }}>{d.tag}</span>}
                                                        </p>
                                                    </div>
                                                ))}
                                                {order.appId && isConnected && order.status < 3 && (
                                                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 8 }}>
                                                        {isSeller && order.status === 1 && <button className="btn btn-warning btn-sm" onClick={() => handleAction(order, "deliver")} disabled={actioning === order.id}>📦 Delivered</button>}
                                                        {isBuyer && order.status === 2 && <button className="btn btn-success btn-sm" onClick={() => handleAction(order, "confirm")} disabled={actioning === order.id}>✅ Confirm</button>}
                                                        {(isBuyer || isSeller) && [1, 2].includes(order.status) && <button className="btn btn-danger btn-sm" onClick={() => handleAction(order, "refund")} disabled={actioning === order.id}>↩️ Refund</button>}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
