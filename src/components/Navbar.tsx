import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { Menu, X, Search, ShoppingCart, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";

const navItems = [
  { label: "Home", path: "/" },
  { label: "Products", path: "/products" },
  { label: "Status", path: "/status" },
  { label: "Reviews", path: "/reviews" },
  { label: "Contact", path: "/contact" },
];

const Navbar = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { totalItems, setIsCartOpen } = useCart();
  const { user } = useAuth();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-center px-4 pt-4">
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="relative w-full max-w-4xl"
      >
        {/* Main glass bar */}
        <div className="relative rounded-2xl border border-white/[0.08] bg-white/[0.04] shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden">
          {/* Inner glass shine */}
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.07] to-transparent pointer-events-none" />
          <div className="absolute inset-0 rounded-2xl backdrop-blur-2xl pointer-events-none" style={{ WebkitBackdropFilter: 'blur(24px)' }} />

          <div className="relative flex h-14 items-center justify-between px-5">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 font-display font-bold tracking-tight shrink-0 group">
              <div className="relative">
                <img src="/favicon.png" alt="DEROX STORE" className="h-9 w-9 rounded-lg transition-transform duration-300 group-hover:scale-110 shadow-[0_0_15px_hsl(var(--primary)/0.5)]" />
                <div className="absolute inset-0 rounded-lg bg-primary/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-md" />
              </div>
              <span className="hidden sm:flex items-baseline gap-1.5 text-lg uppercase">
                <span className="text-gradient-pink tracking-widest">DEROX</span>
                <span className="text-foreground/70 text-xs font-semibold tracking-[0.3em]">STORE</span>
              </span>
            </Link>

            {/* Center nav */}
            <nav className="hidden md:flex items-center">
              <div className="flex items-center rounded-xl bg-white/[0.04] border border-white/[0.06] p-1">
                {navItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="relative px-4 py-1.5 text-sm font-medium transition-all duration-300 rounded-lg"
                    >
                      {/* Active background pill */}
                      {isActive && (
                        <motion.div
                          layoutId="navbar-active"
                          className="absolute inset-0 rounded-lg bg-white/[0.1] border border-white/[0.08] shadow-[0_0_12px_hsl(var(--primary)/0.15)]"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        />
                      )}
                      <span className={`relative z-10 transition-colors duration-300 ${
                        isActive
                          ? "text-primary"
                          : "text-muted-foreground hover:text-foreground"
                      }`}>
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-0.5">
              {[
                { icon: Search, onClick: undefined, label: "Search" },
              ].map(({ icon: Icon, onClick, label }) => (
                <button
                  key={label}
                  onClick={onClick}
                  className="relative h-9 w-9 rounded-xl flex items-center justify-center text-muted-foreground transition-all duration-300 hover:text-foreground hover:bg-white/[0.06] active:scale-95"
                >
                  <Icon size={17} strokeWidth={1.8} />
                </button>
              ))}

              {/* Cart */}
              <button
                onClick={() => setIsCartOpen(true)}
                className="relative h-9 w-9 rounded-xl flex items-center justify-center text-muted-foreground transition-all duration-300 hover:text-foreground hover:bg-white/[0.06] active:scale-95"
              >
                <ShoppingCart size={17} strokeWidth={1.8} />
                {totalItems > 0 && (
                  <motion.span
                    key={totalItems}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-0.5 rounded-full bg-primary text-[9px] font-bold text-primary-foreground flex items-center justify-center shadow-[0_0_8px_hsl(var(--primary)/0.4)]"
                  >
                    {totalItems > 99 ? "99+" : totalItems}
                  </motion.span>
                )}
              </button>

              {/* User */}
              <Link
                to={user ? "/dashboard" : "/auth"}
                className="relative h-9 w-9 rounded-xl flex items-center justify-center text-muted-foreground transition-all duration-300 hover:text-foreground hover:bg-white/[0.06] active:scale-95"
              >
                <User size={17} strokeWidth={1.8} />
                {user && (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.5)]" />
                )}
              </Link>

              {/* Divider */}
              <div className="hidden md:block w-px h-5 bg-white/[0.08] mx-1" />

              {/* Mobile toggle */}
              <button
                className="md:hidden h-9 w-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/[0.06] transition-all duration-300 active:scale-95"
                onClick={() => setMobileOpen(!mobileOpen)}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={mobileOpen ? "close" : "open"}
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                  >
                    {mobileOpen ? <X size={18} /> : <Menu size={18} />}
                  </motion.div>
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scaleY: 0.95 }}
              animate={{ opacity: 1, y: 0, scaleY: 1 }}
              exit={{ opacity: 0, y: -8, scaleY: 0.95 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="mt-2 rounded-2xl border border-white/[0.08] bg-white/[0.04] shadow-[0_8px_32px_rgba(0,0,0,0.4)] overflow-hidden origin-top"
              style={{ backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}
            >
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.06] to-transparent pointer-events-none" />
              <nav className="relative flex flex-col p-2 gap-0.5">
                {navItems.map((item, i) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <motion.div
                      key={item.path}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <Link
                        to={item.path}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 text-sm font-medium py-3 px-4 rounded-xl transition-all duration-200 ${
                          isActive
                            ? "text-primary bg-white/[0.08]"
                            : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
                        }`}
                      >
                        {isActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_6px_hsl(var(--primary)/0.5)]" />
                        )}
                        {item.label}
                      </Link>
                    </motion.div>
                  );
                })}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </header>
  );
};

export default Navbar;
