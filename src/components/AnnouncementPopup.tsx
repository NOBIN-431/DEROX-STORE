import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Megaphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Announcement {
  id: string;
  title: string;
  message: string;
  type: string;
  is_active: boolean;
  display_interval: number;
  display_duration: number;
}

const AnnouncementPopup = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchAnnouncements = async () => {
    const { data } = await supabase
      .from("announcements")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    if (data && data.length > 0) setAnnouncements(data as Announcement[]);
  };

  useEffect(() => {
    fetchAnnouncements();

    // Realtime subscription
    const channel = supabase
      .channel("announcements-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, () => {
        fetchAnnouncements();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // Get current announcement's timing settings
  const current = announcements[currentIndex];
  const displayInterval = (current?.display_interval || 30) * 1000;
  const displayDuration = (current?.display_duration || 8) * 1000;

  const showNext = useCallback(() => {
    if (dismissed || announcements.length === 0) return;
    setCurrentIndex(prev => (prev + 1) % announcements.length);
    setVisible(true);
    timeoutRef.current = setTimeout(() => setVisible(false), displayDuration);
  }, [dismissed, announcements.length, displayDuration]);

  useEffect(() => {
    if (announcements.length === 0 || dismissed) return;

    // Show first after 5 seconds
    const initial = setTimeout(() => {
      setVisible(true);
      timeoutRef.current = setTimeout(() => setVisible(false), displayDuration);
    }, 5000);

    intervalRef.current = setInterval(showNext, displayInterval);

    return () => {
      clearTimeout(initial);
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [showNext, announcements.length, dismissed, displayInterval, displayDuration]);

  const handleClose = () => {
    setVisible(false);
    setDismissed(true);
  };

  if (announcements.length === 0) return null;

  const announcement = announcements[currentIndex] || announcements[0];

  const typeColors: Record<string, string> = {
    offer: "from-primary/20 to-primary/5 border-primary/30",
    update: "from-blue-500/20 to-blue-500/5 border-blue-500/30",
    notice: "from-amber-500/20 to-amber-500/5 border-amber-500/30",
  };

  return (
    <AnimatePresence>
      {visible && !dismissed && (
        <motion.div
          initial={{ opacity: 0, y: 80, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.95 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed bottom-5 right-5 z-50 max-w-xs w-full"
        >
          <div className={`rounded-xl border bg-gradient-to-br backdrop-blur-xl p-4 shadow-2xl ${typeColors[announcement.type] || typeColors.notice}`}>
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0">
                <Megaphone size={16} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-foreground mb-0.5">{announcement.title}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{announcement.message}</p>
              </div>
              <button
                onClick={handleClose}
                className="p-1 rounded-md hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
              >
                <X size={14} />
              </button>
            </div>
            <motion.div
              key={announcement.id + currentIndex}
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: displayDuration / 1000, ease: "linear" }}
              className="h-0.5 bg-primary/40 rounded-full mt-3 origin-left"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AnnouncementPopup;
