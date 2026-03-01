/**
 * TrustChain — API Service
 * ==========================
 * Centralized fetch wrapper for backend API calls.
 */

const API_BASE = "http://localhost:4000/api";

async function request(path, options = {}) {
    const url = `${API_BASE}${path}`;
    const config = {
        headers: { "Content-Type": "application/json" },
        ...options,
    };

    if (config.body && typeof config.body === "object") {
        config.body = JSON.stringify(config.body);
    }

    const res = await fetch(url, config);
    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.error || `Request failed: ${res.status}`);
    }

    return data;
}

// --------------- Listings ---------------
export const listingsApi = {
    getAll: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request(`/listings${query ? `?${query}` : ""}`);
    },
    getById: (id) => request(`/listings/${id}`),
    create: (data) => request("/listings", { method: "POST", body: data }),
    delete: (id) => request(`/listings/${id}`, { method: "DELETE" }),
};

// --------------- Orders ---------------
export const ordersApi = {
    getAll: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request(`/orders${query ? `?${query}` : ""}`);
    },
    getById: (id) => request(`/orders/${id}`),
    create: (data) => request("/orders", { method: "POST", body: data }),
    updateStatus: (id, status) =>
        request(`/orders/${id}/status`, { method: "PATCH", body: { status } }),
};

// --------------- Algorand ---------------
export const algorandApi = {
    getAppState: (appId) => request(`/algorand/app-state/${appId}`),

    createEscrow: (sellerAddress, priceAlgos) =>
        request("/algorand/create-escrow", {
            method: "POST",
            body: { sellerAddress, priceAlgos },
        }),

    buildFundTxns: (buyerAddress, appId, priceAlgos) =>
        request("/algorand/build-fund-txns", {
            method: "POST",
            body: { buyerAddress, appId, priceAlgos },
        }),

    buildActionTxn: (senderAddress, appId, action) =>
        request("/algorand/build-action-txn", {
            method: "POST",
            body: { senderAddress, appId, action },
        }),

    submitTxns: (signedTxns) =>
        request("/algorand/submit", {
            method: "POST",
            body: { signedTxns },
        }),
};
