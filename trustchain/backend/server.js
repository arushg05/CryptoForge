/**
 * TrustChain Backend — Express Server
 * ====================================
 * Main entry point for the TrustChain marketplace API.
 * Serves listings, orders, and Algorand transaction-building endpoints.
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");

const listingsRouter = require("./routes/listings");
const ordersRouter = require("./routes/orders");
const algorandRouter = require("./routes/algorand");

const app = express();
const PORT = process.env.PORT || 4000;

// --------------- Middleware ---------------
app.use(cors());
app.use(express.json());

// --------------- Routes ---------------
app.use("/api/listings", listingsRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/algorand", algorandRouter);

// --------------- Health Check ---------------
app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        service: "TrustChain API",
        timestamp: new Date().toISOString(),
    });
});

app.get("/", (req, res) => {
    res.json({
        message: "TrustChain Backend API is running",
        healthCheck: "/api/health",
        endpoints: ["/api/listings", "/api/orders", "/api/algorand"]
    });
});

// --------------- Start Server ---------------
app.listen(PORT, () => {
    console.log(`\n🚀 TrustChain API running at http://localhost:${PORT}`);
    console.log(`   Health check: http://localhost:${PORT}/api/health`);
    console.log(`   Listings:     http://localhost:${PORT}/api/listings`);
    console.log(`   Orders:       http://localhost:${PORT}/api/orders\n`);
});
