import { motion } from "framer-motion";

export default function AnimatedButton({
    children,
    variant = "primary",
    size = "md",
    disabled = false,
    className = "",
    onClick,
    ...props
}) {
    const base = "inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all cursor-pointer";
    const sizeClass = size === "sm" ? "px-3 py-1.5 text-xs" : size === "lg" ? "px-6 py-3 text-base" : "px-5 py-2.5 text-sm";

    const variants = {
        primary: "bg-accent text-bg hover:brightness-110",
        secondary: "bg-surface border border-border text-text hover:border-border-hover",
        success: "bg-emerald-600 text-white hover:bg-emerald-500",
        warning: "bg-amber-600 text-white hover:bg-amber-500",
        danger: "bg-red-600 text-white hover:bg-red-500",
    };

    return (
        <motion.button
            className={`${base} ${sizeClass} ${variants[variant] || variants.primary} ${disabled ? "opacity-40 pointer-events-none" : ""} ${className}`}
            onClick={disabled ? undefined : onClick}
            disabled={disabled}
            whileTap={disabled ? {} : { scale: 0.97 }}
            {...props}
        >
            {children}
        </motion.button>
    );
}
