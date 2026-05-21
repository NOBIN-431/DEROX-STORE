import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const sections = [
  {
    title: "1. Use of the Website",
    content: "By accessing and using DEROX STORE, you agree to comply with these Terms of Service. You must be at least 18 years old or have parental consent to use our services. You agree not to use the website for any unlawful or prohibited activities.",
  },
  {
    title: "2. Products & Services",
    content: "All products sold on DEROX STORE are digital goods. Product descriptions are provided for informational purposes. We strive to ensure accuracy but do not guarantee that all product details are error-free. Products are subject to availability.",
  },
  {
    title: "3. Payment Policies",
    content: "All payments are processed securely through our payment gateway. Prices are listed in BDT (Bangladeshi Taka). Payment must be completed before delivery of digital goods. We accept major credit cards and digital payment methods.",
  },
  {
    title: "4. Delivery & Shipping",
    content: "Digital products are delivered instantly after payment confirmation. Delivery is made via email or directly through your account dashboard. If you do not receive your product within 24 hours, please contact our support team.",
  },
  {
    title: "5. Refund & Return Policy",
    content: "Due to the digital nature of our products, all sales are final. Refunds may be considered on a case-by-case basis if the product is defective or not as described. Refund requests must be submitted within 48 hours of purchase.",
  },
  {
    title: "6. User Responsibilities",
    content: "Users are responsible for maintaining the confidentiality of their account credentials. You agree not to share, resell, or distribute purchased products unless explicitly permitted. Any violation may result in account termination.",
  },
  {
    title: "7. Limitation of Liability",
    content: "DEROX STORE shall not be liable for any indirect, incidental, or consequential damages arising from the use of our products or services. Our total liability shall not exceed the amount paid for the specific product in question.",
  },
  {
    title: "8. Changes to Terms",
    content: "We reserve the right to modify these Terms of Service at any time. Changes will be posted on this page with an updated revision date. Continued use of the website constitutes acceptance of the updated terms.",
  },
];

const Terms = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-20 px-4">
        <div className="container mx-auto max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
            <h1 className="font-display text-4xl font-bold mb-2">
              Terms of <span className="text-gradient-pink">Service</span>
            </h1>
            <p className="text-muted-foreground text-sm">Last updated: February 27, 2026</p>
          </motion.div>

          <div className="space-y-6">
            {sections.map((section, i) => (
              <motion.div
                key={section.title}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="rounded-xl bg-secondary border border-border p-5"
              >
                <h2 className="font-display text-sm font-semibold mb-2">{section.title}</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">{section.content}</p>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 text-center text-xs text-muted-foreground"
          >
            See also our <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Terms;
