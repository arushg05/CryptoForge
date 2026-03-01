/**
 * TrustChain — Wallet Context
 * =============================
 * React context for Pera Wallet integration.
 * Provides connect, disconnect, and transaction signing.
 */

import { createContext, useContext, useState, useCallback, useRef, useEffect } from "react";
import { PeraWalletConnect } from "@perawallet/connect";
import * as algosdk from "algosdk";

const WalletContext = createContext(null);

// Pera Wallet instance (singleton)
const peraWallet = new PeraWalletConnect();

export function WalletProvider({ children }) {
    const [address, setAddress] = useState(null);
    const [isConnecting, setIsConnecting] = useState(false);
    const isReconnecting = useRef(false);

    // Auto-reconnect on mount
    useEffect(() => {
        if (isReconnecting.current) return;
        isReconnecting.current = true;

        peraWallet
            .reconnectSession()
            .then((accounts) => {
                if (accounts.length) {
                    setAddress(accounts[0]);
                    peraWallet.connector?.on("disconnect", handleDisconnect);
                }
            })
            .catch(() => {
                // No previous session
            });
    }, []);

    const handleDisconnect = useCallback(() => {
        setAddress(null);
    }, []);

    /**
     * Connect to Pera Wallet
     */
    const connect = useCallback(async () => {
        setIsConnecting(true);
        try {
            const accounts = await peraWallet.connect();
            setAddress(accounts[0]);
            peraWallet.connector?.on("disconnect", handleDisconnect);
            return accounts[0];
        } catch (err) {
            if (err?.data?.type !== "CONNECT_MODAL_CLOSED") {
                console.error("Wallet connection error:", err);
            }
            return null;
        } finally {
            setIsConnecting(false);
        }
    }, [handleDisconnect]);

    /**
     * Disconnect wallet
     */
    const disconnect = useCallback(async () => {
        try {
            await peraWallet.disconnect();
        } catch {
            // ignore
        }
        setAddress(null);
    }, []);

    /**
     * Sign transactions using Pera Wallet
     * @param {Array} txnsToSign - Array of { txn: base64EncodedUnsignedTxn }
     * @returns {Array} Array of signed transaction blobs (Uint8Array)
     */
    const signTransactions = useCallback(
        async (txnsToSign) => {
            if (!address) throw new Error("Wallet not connected");

            // Format for Pera Wallet signing
            const signableTxns = txnsToSign.map((item) => {
                // Decode base64 to Uint8Array then use algosdk to get the transaction object
                const decodedBytes = new Uint8Array(Buffer.from(item.txn, "base64"));
                const txnObj = algosdk.decodeUnsignedTransaction(decodedBytes);

                return {
                    txn: txnObj,
                    signers: [address],
                };
            });

            const signedTxns = await peraWallet.signTransaction([signableTxns]);
            return signedTxns;
        },
        [address]
    );

    /**
     * Shorten address for display: ABCD...WXYZ
     */
    const shortAddress = address
        ? `${address.slice(0, 4)}...${address.slice(-4)}`
        : null;

    return (
        <WalletContext.Provider
            value={{
                address,
                shortAddress,
                isConnecting,
                connect,
                disconnect,
                signTransactions,
                isConnected: !!address,
            }}
        >
            {children}
        </WalletContext.Provider>
    );
}

export function useWallet() {
    const ctx = useContext(WalletContext);
    if (!ctx) throw new Error("useWallet must be used within WalletProvider");
    return ctx;
}
