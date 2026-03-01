/**
 * TrustChain — Layout Wrapper
 * Full-page layout with floating glow orbs and grid background
 */
import { motion } from "framer-motion";

export default function LayoutWrapper({ children }) {
    return (
        <div className="relative min-h-screen overflow-hidden">
            {/* Floating glow orbs */}
            <div className="glow-orb glow-orb-1" />
            <div className="glow-orb glow-orb-2" />
            <div className="glow-orb glow-orb-3" />

            {/* Grid background */}
            <div className="fixed inset-0 bg-grid opacity-40 pointer-events-none" />

            {/* Content */}
            <motion.div
                className="relative z-10"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4 }}
            >
                {children}
            </motion.div>
        </div>
    );
}
