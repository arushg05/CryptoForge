/**
 * TrustChain — Orders Routes
 * ============================
 * Tracks escrow orders and maps them to on-chain state.
 */

const express = require("express");
const { v4: uuidv4 } = require("uuid");
const router = express.Router();

// --------------- In-Memory Store ---------------
const orders = [];

// Status labels matching smart contract states
const STATUS_LABELS = {
    0: "Created",
    1: "Funded",
    2: "Delivered",
    3: "Completed",
    4: "Refunded",
};

// --------------- Routes ---------------

/**
 * POST /api/orders
 * Body: { listingId, listingTitle, price, buyer, seller, appId }
 */
router.post("/", (req, res) => {
    const { listingId, listingTitle, price, buyer, seller, appId } = req.body;

    if (!listingId || !buyer || !seller) {
        return res
            .status(400)
            .json({ error: "listingId, buyer, and seller are required" });
    }

    const order = {
        id: uuidv4(),
        listingId,
        listingTitle: listingTitle || "",
        price: parseFloat(price) || 0,
        buyer,
        seller,
        appId: appId || null,
        status: 0,
        statusLabel: STATUS_LABELS[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    orders.push(order);
    res.status(201).json(order);
});

/**
 * GET /api/orders
 * Query params: buyer, seller
 */
router.get("/", (req, res) => {
    let result = [...orders];
    const { buyer, seller } = req.query;

    if (buyer) {
        result = result.filter((o) => o.buyer === buyer);
    }
    if (seller) {
        result = result.filter((o) => o.seller === seller);
    }

    // Return newest first
    result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(result);
});

/**
 * GET /api/orders/:id
 */
router.get("/:id", (req, res) => {
    const order = orders.find((o) => o.id === req.params.id);
    if (!order) {
        return res.status(404).json({ error: "Order not found" });
    }
    res.json(order);
});

/**
 * PATCH /api/orders/:id/status
 * Body: { status } — integer 0-4
 */
router.patch("/:id/status", (req, res) => {
    const order = orders.find((o) => o.id === req.params.id);
    if (!order) {
        return res.status(404).json({ error: "Order not found" });
    }

    const { status } = req.body;
    if (status === undefined || status < 0 || status > 4) {
        return res.status(400).json({ error: "Invalid status (must be 0-4)" });
    }

    order.status = parseInt(status);
    order.statusLabel = STATUS_LABELS[order.status];
    order.updatedAt = new Date().toISOString();

    res.json(order);
});

module.exports = router;
