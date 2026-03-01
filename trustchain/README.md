# TrustChain — Secure Escrow-Based Campus Marketplace on Algorand

A full-stack peer-to-peer campus marketplace with **on-chain escrow checkout** powered by the Algorand blockchain (TestNet).

![Algorand](https://img.shields.io/badge/Algorand-TestNet-blue?style=flat-square)
![PyTeal](https://img.shields.io/badge/Smart%20Contract-PyTeal-purple?style=flat-square)
![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61dafb?style=flat-square)
![Express](https://img.shields.io/badge/Backend-Express.js-green?style=flat-square)

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                       FRONTEND                              │
│  React + Vite │ Pera Wallet │ Dark Glassmorphism UI        │
│  ───────────────────────────────────────────────────────── │
│  Marketplace │ Create Listing │ Orders │ Escrow Checkout   │
└────────────────────────┬────────────────────────────────────┘
                         │ REST API
┌────────────────────────▼────────────────────────────────────┐
│                       BACKEND                               │
│  Express.js │ algosdk │ In-Memory Store                    │
│  ───────────────────────────────────────────────────────── │
│  /api/listings │ /api/orders │ /api/algorand               │
│  (CRUD)        │ (tracking)  │ (txn builder)               │
└────────────────────────┬────────────────────────────────────┘
                         │ algosdk / REST
┌────────────────────────▼────────────────────────────────────┐
│                   ALGORAND TESTNET                          │
│  PyTeal Stateful Smart Contract (Escrow)                   │
│  ───────────────────────────────────────────────────────── │
│  Global State: seller, buyer, price, status, created_at    │
│  Methods: fund, deliver, confirm, refund                   │
│  Inner Transactions for fund release/refund                │
└─────────────────────────────────────────────────────────────┘
```

---

## Escrow Flow

```
  BUYER                    SMART CONTRACT                 SELLER
    │                           │                            │
    │   1. Create Escrow        │                            │
    │   (App Creation Txn)      │                            │
    │──────────────────────────►│  status = CREATED (0)      │
    │                           │                            │
    │   2. Fund Escrow          │                            │
    │   [Payment + AppCall]     │                            │
    │   (Atomic Group Txn)      │                            │
    │──────────────────────────►│  status = FUNDED (1)       │
    │                           │  buyer = sender            │
    │                           │  funds locked 🔒           │
    │                           │                            │
    │                           │  3. Mark Delivered         │
    │                           │◄───────────────────────────│
    │                           │  status = DELIVERED (2)    │
    │                           │                            │
    │   4. Confirm Delivery     │                            │
    │──────────────────────────►│  status = COMPLETED (3)    │
    │                           │  Inner Txn: pay seller 💸  │
    │                           │──────────────────────────► │
    │                           │                            │
    │        OR: Refund         │                            │
    │──────────────────────────►│  status = REFUNDED (4)     │
    │  ◄────────────────────────│  Inner Txn: pay buyer ↩️   │
```

### Atomic Transaction Groups

The **fund** step uses an **Atomic Transaction Group** — two transactions that either both succeed or both fail:

1. **Payment Transaction**: Buyer pays `price` microAlgos to the escrow app address
2. **Application Call**: Updates the contract state to `FUNDED` and records the buyer

This ensures funds can't be locked without the state update, and the state can't update without the payment.

---

## Folder Structure

```
trustchain/
├── contracts/
│   ├── escrow_contract.py     # PyTeal smart contract source
│   ├── deploy.py              # TestNet deployment script
│   ├── requirements.txt       # Python dependencies
│   └── .env.example           # Deployer mnemonic template
├── backend/
│   ├── server.js              # Express entry point
│   ├── package.json
│   ├── .env.example
│   └── routes/
│       ├── listings.js        # CRUD for marketplace listings
│       ├── orders.js          # Order status tracking
│       └── algorand.js        # Txn builder & chain reader
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx           # App entry with providers
│       ├── App.jsx            # Routing & navbar
│       ├── index.css          # Design system
│       ├── context/
│       │   └── WalletContext.jsx   # Pera Wallet integration
│       ├── pages/
│       │   ├── Marketplace.jsx     # Browse & search listings
│       │   ├── CreateListing.jsx   # Sell item form
│       │   └── Orders.jsx         # Order tracking dashboard
│       ├── components/
│       │   └── EscrowCheckout.jsx  # Escrow checkout modal
│       └── services/
│           └── api.js             # Backend API client
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** v18+ and npm
- **Python** 3.10+ and pip
- **Pera Wallet** (mobile app or browser extension)
- Algorand TestNet account (funded via [TestNet Faucet](https://bank.testnet.algorand.network/))

### 1. Smart Contract Setup

```bash
cd contracts

# Install Python dependencies
pip install -r requirements.txt

# Compile TEAL files
python escrow_contract.py
# → Outputs: escrow_approval.teal, escrow_clear.teal

# (Optional) Deploy to TestNet
cp .env.example .env
# Edit .env with your DEPLOYER_MNEMONIC
python deploy.py
# → Outputs the App ID
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with APP_ID from deploy step

# Start server
npm run dev
# → Runs at http://localhost:4000
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies (already done if scaffolded)
npm install

# Start dev server
npm run dev
# → Runs at http://localhost:5173
```

### 4. Usage

1. Open http://localhost:5173
2. Click **🔗 Connect Wallet** → connect Pera Wallet
3. Browse **Marketplace** or create a listing via **Sell Item**
4. Click **🔒 Buy with Escrow** on any listing
5. Sign the escrow creation transaction in Pera Wallet
6. Enter the App ID and fund the escrow
7. Track order status in **Orders** page
8. Seller marks delivered → Buyer confirms → Funds released!

---

## Smart Contract Details

### Global State

| Key        | Type  | Description                        |
|------------|-------|------------------------------------|
| `seller`   | bytes | Seller's Algorand address          |
| `buyer`    | bytes | Buyer's Algorand address           |
| `price`    | uint  | Price in microAlgos                |
| `status`   | uint  | Escrow state (0-4)                 |
| `created_at`| uint | Algorand round at creation         |

### State Machine

| State     | Value | Transitions                            |
|-----------|-------|----------------------------------------|
| Created   | 0     | → Funded (buyer funds escrow)          |
| Funded    | 1     | → Delivered / Refunded                 |
| Delivered | 2     | → Completed / Refunded                 |
| Completed | 3     | Terminal (funds released to seller)    |
| Refunded  | 4     | Terminal (funds returned to buyer)     |

### Security Features

- **Atomic Groups**: Fund step requires payment + app call in same group
- **Role Enforcement**: Only seller can mark delivered, only buyer can confirm
- **Inner Transactions**: Fund release handled by contract (not wallet-to-wallet)
- **Timeout Protection**: Automatic refund eligibility after ~1000 rounds

---

## API Endpoints

### Listings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/listings` | Get all listings (search, minPrice, maxPrice) |
| GET    | `/api/listings/:id` | Get listing by ID |
| POST   | `/api/listings` | Create listing |
| DELETE | `/api/listings/:id` | Delete listing |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/orders` | Get all orders (buyer, seller filter) |
| GET    | `/api/orders/:id` | Get order by ID |
| POST   | `/api/orders` | Create order |
| PATCH  | `/api/orders/:id/status` | Update order status |

### Algorand
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/algorand/app-state/:appId` | Read on-chain app state |
| POST   | `/api/algorand/create-escrow` | Build app creation txn |
| POST   | `/api/algorand/build-fund-txns` | Build atomic fund group |
| POST   | `/api/algorand/build-action-txn` | Build deliver/confirm/refund |
| POST   | `/api/algorand/submit` | Submit signed transactions |

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Smart Contract | PyTeal (compiles to TEAL v6) |
| Blockchain | Algorand TestNet |
| Backend | Node.js + Express |
| Frontend | React + Vite |
| Wallet | Pera Wallet (WalletConnect) |
| Styling | Vanilla CSS (dark glassmorphism) |
| SDK | algosdk (JS) + py-algorand-sdk |

---

## License

MIT
