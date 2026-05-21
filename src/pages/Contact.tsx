import { useState } from "react";
import { motion } from "framer-motion";
import { Send, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";

const Contact = () => {
  const [focused, setFocused] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.email.trim()) errs.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Invalid email";
    if (!form.message.trim()) errs.message = "Message is required";
    else if (form.message.length > 1000) errs.message = "Message is too long";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitted(true);
    toast.success("Your message has been sent successfully!");
  };

  if (submitted) {
    return (
      <PageTransition>
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="pt-24 pb-20 px-4">
          <div className="container mx-auto max-w-lg text-center py-20">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }}>
              <CheckCircle size={64} className="mx-auto text-primary mb-4" />
            </motion.div>
            <h2 className="font-display text-2xl font-bold mb-2">Message Sent!</h2>
            <p className="text-muted-foreground text-sm mb-6">We'll get back to you as soon as possible.</p>
            <button
              onClick={() => { setSubmitted(false); setForm({ name: "", email: "", message: "" }); }}
              className="text-sm text-primary hover:underline"
            >
              Send another message
            </button>
          </div>
        </main>
        <Footer />
      </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-20 px-4">
        <div className="container mx-auto max-w-lg">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
            <h1 className="font-display text-4xl font-bold mb-2">
              Get in <span className="text-gradient-pink">Touch</span>
            </h1>
            <p className="text-muted-foreground">Have a question? We'd love to hear from you.</p>
          </motion.div>

          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="space-y-5"
            onSubmit={handleSubmit}
          >
            {[
              { id: "name", label: "Name", type: "text", placeholder: "Your name" },
              { id: "email", label: "Email", type: "email", placeholder: "you@example.com" },
            ].map((field) => (
              <div key={field.id}>
                <label htmlFor={field.id} className="block text-xs font-medium text-muted-foreground mb-1.5">
                  {field.label}
                </label>
                <input
                  id={field.id}
                  type={field.type}
                  placeholder={field.placeholder}
                  value={form[field.id as keyof typeof form]}
                  onChange={(e) => setForm({ ...form, [field.id]: e.target.value })}
                  onFocus={() => setFocused(field.id)}
                  onBlur={() => setFocused(null)}
                  maxLength={field.id === "name" ? 100 : 255}
                  className={`w-full rounded-lg bg-secondary border px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                    errors[field.id] ? "border-destructive" : focused === field.id ? "border-primary" : "border-border"
                  }`}
                />
                {errors[field.id] && <p className="text-xs text-destructive mt-1">{errors[field.id]}</p>}
              </div>
            ))}

            <div>
              <label htmlFor="message" className="block text-xs font-medium text-muted-foreground mb-1.5">
                Message
              </label>
              <textarea
                id="message"
                rows={5}
                placeholder="Tell us what's on your mind..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                onFocus={() => setFocused("message")}
                onBlur={() => setFocused(null)}
                maxLength={1000}
                className={`w-full rounded-lg bg-secondary border px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground resize-none transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  errors.message ? "border-destructive" : focused === "message" ? "border-primary" : "border-border"
                }`}
              />
              {errors.message && <p className="text-xs text-destructive mt-1">{errors.message}</p>}
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 font-display text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98]"
            >
              <Send size={16} />
              Send Message
            </button>
          </motion.form>
        </div>
      </main>
      <Footer />
    </div>
    </PageTransition>
  );
};

export default Contact;
