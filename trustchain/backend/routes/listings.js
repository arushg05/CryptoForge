/**
 * TrustChain — Listings Routes
 * ==============================
 * CRUD operations for marketplace product listings.
 * Uses in-memory store (swap with MongoDB for production).
 */

const express = require("express");
const { v4: uuidv4 } = require("uuid");
const router = express.Router();

// --------------- In-Memory Store ---------------
const listings = [];

// Seed some sample listings for demo
const seedListings = [
    {
        id: uuidv4(),
        title: "Data Structures Textbook",
        description:
            "Cormen CLRS 4th Edition — like new condition, no highlights.",
        price: 5.0,
        imageUrl:
            "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400",
        seller: "",
        createdAt: new Date().toISOString(),
    },
    {
        id: uuidv4(),
        title: "TI-84 Plus Calculator",
        description: "Graphing calculator, works perfectly. Includes cover.",
        price: 12.5,
        imageUrl:
            "https://images.unsplash.com/photo-1564466809058-bf4114d55352?w=400",
        seller: "",
        createdAt: new Date().toISOString(),
    },
    {
        id: uuidv4(),
        title: "MacBook Pro Charger (USB-C)",
        description: "67W USB-C charger, compatible with MacBook Pro 14-inch.",
        price: 8.0,
        imageUrl:
            "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400",
        seller: "",
        createdAt: new Date().toISOString(),
    },
    {
        id: uuidv4(),
        title: "Wireless Earbuds",
        description: "Sony WF-1000XM4, noise cancelling. Comes with all ear tips.",
        price: 25.0,
        imageUrl:
            "https://images.unsplash.com/photo-1590658268037-6bf12f032f55?w=400",
        seller: "",
        createdAt: new Date().toISOString(),
    },
];

listings.push(...seedListings);

// --------------- Routes ---------------

/**
 * GET /api/listings
 * Query params: search, minPrice, maxPrice
 */
router.get("/", (req, res) => {
    let result = [...listings];
    const { search, minPrice, maxPrice } = req.query;

    // Search by title (case-insensitive)
    if (search) {
        const term = search.toLowerCase();
        result = result.filter((l) => l.title.toLowerCase().includes(term));
    }

    // Filter by price range
    if (minPrice) {
        result = result.filter((l) => l.price >= parseFloat(minPrice));
    }
    if (maxPrice) {
        result = result.filter((l) => l.price <= parseFloat(maxPrice));
    }

    res.json(result);
});

/**
 * GET /api/listings/:id
 */
router.get("/:id", (req, res) => {
    const listing = listings.find((l) => l.id === req.params.id);
    if (!listing) {
        return res.status(404).json({ error: "Listing not found" });
    }
    res.json(listing);
});

/**
 * POST /api/listings
 * Body: { title, description, price, imageUrl, seller }
 */
router.post("/", (req, res) => {
    const { title, description, price, imageUrl, seller } = req.body;

    if (!title || price === undefined) {
        return res.status(400).json({ error: "Title and price are required" });
    }

    const listing = {
        id: uuidv4(),
        title,
        description: description || "",
        price: parseFloat(price),
        imageUrl: imageUrl || "",
        seller: seller || "",
        createdAt: new Date().toISOString(),
    };

    listings.push(listing);
    res.status(201).json(listing);
});

/**
 * DELETE /api/listings/:id
 */
router.delete("/:id", (req, res) => {
    const index = listings.findIndex((l) => l.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: "Listing not found" });
    }
    listings.splice(index, 1);
    res.json({ message: "Listing deleted" });
});

module.exports = router;
