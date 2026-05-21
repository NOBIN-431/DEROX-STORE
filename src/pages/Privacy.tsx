import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const sections = [
  {
    title: "1. Information We Collect",
    content: "We collect information you provide directly, such as your name, email address, and payment details when making a purchase. We also collect usage data including browser type, IP address, and pages visited to improve our services.",
  },
  {
    title: "2. How We Use Your Data",
    content: "Your data is used to process orders, provide customer support, send order confirmations, and improve our website experience. We may also use your email for promotional communications, which you can opt out of at any time.",
  },
  {
    title: "3. Data Security",
    content: "We implement industry-standard security measures including SSL encryption, secure payment processing, and encrypted data storage to protect your personal information from unauthorized access, disclosure, or misuse.",
  },
  {
    title: "4. Cookies",
    content: "We use cookies and similar technologies to enhance your browsing experience, remember your preferences, and analyze site traffic. You can control cookie settings through your browser preferences. Essential cookies are required for the website to function properly.",
  },
  {
    title: "5. Third-Party Services",
    content: "We may share your data with trusted third-party service providers for payment processing, analytics, and customer support. These providers are contractually obligated to protect your data and use it only for the specified purposes.",
  },
  {
    title: "6. Your Rights",
    content: "You have the right to access, update, or delete your personal data at any time. You can request a copy of your data, ask for corrections, or request deletion by contacting our support team. We will respond to all requests within 30 days.",
  },
  {
    title: "7. Data Retention",
    content: "We retain your personal data only for as long as necessary to fulfill the purposes outlined in this policy. Transaction records may be kept for legal and accounting purposes as required by applicable law.",
  },
  {
    title: "8. Changes to This Policy",
    content: "We may update this Privacy Policy periodically. Any changes will be posted on this page with a revised date. We encourage you to review this policy regularly to stay informed about how we protect your data.",
  },
];

const Privacy = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-20 px-4">
        <div className="container mx-auto max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
            <h1 className="font-display text-4xl font-bold mb-2">
              Privacy <span className="text-gradient-pink">Policy</span>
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
            See also our <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>
          </motion.div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Privacy;
