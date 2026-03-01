import { Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import Navbar from "./components/Navbar";
import Landing from "./pages/Landing";
import Marketplace from "./pages/Marketplace";
import CreateListing from "./pages/CreateListing";
import Orders from "./pages/Orders";
import ProductDetail from "./pages/ProductDetail";

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#161b2e",
            color: "#e4e8f1",
            border: "1px solid #2d3555",
            borderRadius: 12,
            fontSize: 14,
          },
        }}
      />
      <Navbar />
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/create" element={<CreateListing />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/product/:id" element={<ProductDetail />} />
        </Routes>
      </main>
      <footer style={{ textAlign: "center", padding: 24, fontSize: 12, color: "var(--color-text-faint)", borderTop: "1px solid var(--color-border)" }}>
        TrustChain — Secure Escrow Marketplace on <span style={{ color: "var(--color-accent)" }}>Algorand TestNet</span>
      </footer>
    </>
  );
}
