/**
 * TrustChain — Algorand Transaction Builder Routes
 * ===================================================
 * Builds unsigned transactions for the frontend to sign via Pera Wallet.
 * Also provides on-chain state reading endpoints.
 */

const express = require("express");
const algosdk = require("algosdk");
const router = express.Router();

// --------------- Algorand Client ---------------
const algodServer =
    process.env.ALGOD_SERVER || "https://testnet-api.algonode.cloud";
const algodToken = process.env.ALGOD_TOKEN || "";
const algodPort = process.env.ALGOD_PORT || "";

const algodClient = new algosdk.Algodv2(algodToken, algodServer, algodPort);

// --------------- Helpers ---------------

/**
 * Encode a string as Uint8Array for app args
 */
function encodeAppArg(str) {
    return new Uint8Array(Buffer.from(str, "utf8"));
}

/**
 * Read global state of an application
 */
async function readAppGlobalState(appId) {
    try {
        const appInfo = await algodClient.getApplicationByID(appId).do();
        const globalState = appInfo["params"]["global-state"] || [];

        const state = {};
        for (const item of globalState) {
            const key = Buffer.from(item.key, "base64").toString("utf8");
            const value = item.value;

            if (value.type === 1) {
                // bytes
                state[key] = Buffer.from(value.bytes, "base64").toString("utf8");
                // Check if it looks like an Algorand address (32 bytes)
                const rawBytes = Buffer.from(value.bytes, "base64");
                if (rawBytes.length === 32) {
                    state[key] = algosdk.encodeAddress(rawBytes);
                }
            } else {
                // uint
                state[key] = value.uint;
            }
        }
        return state;
    } catch (err) {
        console.error("Error reading app state:", err.message);
        return null;
    }
}

// --------------- Routes ---------------

/**
 * GET /api/algorand/app-state/:appId
 * Read the global state of an escrow application
 */
router.get("/app-state/:appId", async (req, res) => {
    try {
        const appId = parseInt(req.params.appId);
        const state = await readAppGlobalState(appId);

        if (!state) {
            return res.status(404).json({ error: "Application not found" });
        }

        res.json({
            appId,
            state,
            statusLabels: {
                0: "Created",
                1: "Funded",
                2: "Delivered",
                3: "Completed",
                4: "Refunded",
            },
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/algorand/build-fund-txns
 * Build atomic group: [PaymentTxn → escrow app, AppCallTxn(fund)]
 *
 * Body: { buyerAddress, appId, priceAlgos, sellerAddress }
 * Returns: { txns: [base64EncodedUnsignedTxn, ...], groupId }
 */
router.post("/build-fund-txns", async (req, res) => {
    try {
        const { buyerAddress, appId, priceAlgos } = req.body;

        if (!buyerAddress || !appId || !priceAlgos) {
            return res
                .status(400)
                .json({ error: "buyerAddress, appId, and priceAlgos are required" });
        }

        const suggestedParams = await algodClient.getTransactionParams().do();
        const appAddr = algosdk.getApplicationAddress(appId);
        const priceInMicroAlgos = Math.round(priceAlgos * 1_000_000);

        // Transaction 1: Payment to escrow app address
        const paymentTxn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
            from: buyerAddress,
            to: appAddr,
            amount: priceInMicroAlgos,
            suggestedParams,
        });

        // Transaction 2: App call with "fund" argument
        const appCallTxn =
            algosdk.makeApplicationNoOpTxnFromObject({
                from: buyerAddress,
                appIndex: parseInt(appId),
                appArgs: [encodeAppArg("fund")],
                suggestedParams,
            });

        // Group the transactions
        const txnGroup = algosdk.assignGroupID([paymentTxn, appCallTxn]);

        // Encode for frontend signing
        const encodedTxns = txnGroup.map((txn) => ({
            txn: Buffer.from(algosdk.encodeUnsignedTransaction(txn)).toString(
                "base64"
            ),
        }));

        res.json({
            txns: encodedTxns,
            appAddress: appAddr,
            priceInMicroAlgos,
            message: "Sign both transactions with Pera Wallet to fund escrow",
        });
    } catch (err) {
        console.error("Error building fund txns:", err);
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/algorand/build-action-txn
 * Build a single app call for: deliver, confirm, refund
 *
 * Body: { senderAddress, appId, action }
 * action: "deliver" | "confirm" | "refund"
 * Returns: { txn: base64EncodedUnsignedTxn }
 */
router.post("/build-action-txn", async (req, res) => {
    try {
        const { senderAddress, appId, action } = req.body;

        if (!senderAddress || !appId || !action) {
            return res
                .status(400)
                .json({ error: "senderAddress, appId, and action are required" });
        }

        const validActions = ["deliver", "confirm", "refund"];
        if (!validActions.includes(action)) {
            return res
                .status(400)
                .json({ error: `Invalid action. Must be one of: ${validActions.join(", ")}` });
        }

        const suggestedParams = await algodClient.getTransactionParams().do();

        // For confirm and refund, we need extra budget for inner transactions
        const appCallTxn =
            algosdk.makeApplicationNoOpTxnFromObject({
                from: senderAddress,
                appIndex: parseInt(appId),
                appArgs: [encodeAppArg(action)],
                suggestedParams,
            });

        const encodedTxn = Buffer.from(
            algosdk.encodeUnsignedTransaction(appCallTxn)
        ).toString("base64");

        res.json({
            txn: encodedTxn,
            action,
            message: `Sign this transaction to ${action} the escrow`,
        });
    } catch (err) {
        console.error("Error building action txn:", err);
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/algorand/submit
 * Submit a signed transaction (or group) to the network
 *
 * Body: { signedTxns: [base64SignedTxn, ...] }
 */
router.post("/submit", async (req, res) => {
    try {
        const { signedTxns } = req.body;

        if (!signedTxns || !signedTxns.length) {
            return res.status(400).json({ error: "signedTxns array is required" });
        }

        // Decode base64 signed transactions
        const decoded = signedTxns.map((stxn) => new Uint8Array(Buffer.from(stxn, "base64")));

        // Submit
        const { txId } = await algodClient.sendRawTransaction(decoded).do();

        // Wait for confirmation
        const result = await algosdk.waitForConfirmation(algodClient, txId, 4);

        res.json({
            txId,
            confirmedRound: result["confirmed-round"],
            explorerUrl: `https://testnet.explorer.perawallet.app/tx/${txId}`,
            message: "Transaction confirmed!",
        });
    } catch (err) {
        console.error("Error submitting txn:", err);
        res.status(500).json({ error: err.message });
    }
});

/**
 * POST /api/algorand/create-escrow
 * Creates a new escrow application on-chain.
 * This builds the app creation txn for the seller to sign.
 *
 * Body: { sellerAddress, priceAlgos }
 * Returns: { txn: base64 unsigned txn }
 */
router.post("/create-escrow", async (req, res) => {
    try {
        const { sellerAddress, priceAlgos } = req.body;

        if (!sellerAddress || !priceAlgos) {
            return res
                .status(400)
                .json({ error: "sellerAddress and priceAlgos are required" });
        }

        const suggestedParams = await algodClient.getTransactionParams().do();
        const priceInMicroAlgos = Math.round(priceAlgos * 1_000_000);

        // Read compiled TEAL from contracts directory
        const fs = require("fs");
        const path = require("path");
        const approvalPath = path.join(
            __dirname,
            "..",
            "..",
            "contracts",
            "escrow_approval.teal"
        );
        const clearPath = path.join(
            __dirname,
            "..",
            "..",
            "contracts",
            "escrow_clear.teal"
        );

        let approvalSource, clearSource;
        try {
            approvalSource = fs.readFileSync(approvalPath, "utf8");
            clearSource = fs.readFileSync(clearPath, "utf8");
        } catch {
            return res.status(500).json({
                error:
                    "TEAL files not found. Run 'python escrow_contract.py' in the contracts/ directory first.",
            });
        }

        // Compile TEAL via algod
        const approvalCompiled = await algodClient.compile(approvalSource).do();
        const clearCompiled = await algodClient.compile(clearSource).do();

        const approvalProgram = new Uint8Array(
            Buffer.from(approvalCompiled.result, "base64")
        );
        const clearProgram = new Uint8Array(
            Buffer.from(clearCompiled.result, "base64")
        );

        // App args: [seller_address_bytes, price_microalgos_bytes]
        const sellerAddrBytes = algosdk.decodeAddress(sellerAddress).publicKey;
        const priceBytes = algosdk.encodeUint64(priceInMicroAlgos);

        const txn = algosdk.makeApplicationCreateTxnFromObject({
            from: sellerAddress,
            suggestedParams,
            onComplete: algosdk.OnApplicationComplete.NoOpOC,
            approvalProgram,
            clearProgram,
            numGlobalInts: 3,
            numGlobalByteSlices: 2,
            numLocalInts: 0,
            numLocalByteSlices: 0,
            appArgs: [sellerAddrBytes, priceBytes],
        });

        const encodedTxn = Buffer.from(
            algosdk.encodeUnsignedTransaction(txn)
        ).toString("base64");

        res.json({
            txn: encodedTxn,
            priceInMicroAlgos,
            message:
                "Sign this transaction with Pera Wallet to create your escrow contract",
        });
    } catch (err) {
        console.error("Error creating escrow:", err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
