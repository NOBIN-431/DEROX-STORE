import { Link } from "react-router-dom";
import { Youtube, MessageCircle } from "lucide-react";

const Footer = () => {
  return (
    <footer className="border-t border-border bg-background py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <img src="/favicon.png" alt="DEROX STORE" className="h-9 w-9 rounded-lg shadow-[0_0_15px_hsl(var(--primary)/0.5)]" />
              <h3 className="font-display text-xl font-bold uppercase tracking-widest">
                <span className="text-gradient-pink">DEROX</span> <span className="text-foreground/70 text-sm">STORE</span>
              </h3>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Premium neon-themed gaming marketplace. Instant delivery, top-tier products, unbeatable prices.
            </p>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground mb-4">Quick Links</h4>
            <div className="flex flex-col gap-2">
              {["Products", "Status", "Contact"].map((link) => (
                <Link
                  key={link}
                  to={`/${link.toLowerCase()}`}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  {link}
                </Link>
              ))}
              <Link to="/terms" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                Terms of Service
              </Link>
              <Link to="/privacy" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                Privacy Policy
              </Link>
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground mb-4">Stay Connected</h4>
            <p className="text-sm text-muted-foreground mb-4">Subscribe to our newsletter for exclusive deals.</p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 rounded-lg bg-secondary border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
              <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity">
                Join
              </button>
            </div>
            <div className="flex gap-3 mt-4">
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <MessageCircle size={20} />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Youtube size={20} />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border text-center text-xs text-muted-foreground">
          © 2026 DEROX STORE. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
