import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Eye, EyeOff, Loader2, RefreshCw, Megaphone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

interface Announcement {
  id: string;
  title: string;
  message: string;
  type: string;
  is_active: boolean;
  display_interval: number;
  display_duration: number;
  created_at: string;
}

const TYPE_OPTIONS = [
  { value: "offer", label: "🔥 Offer", color: "bg-primary/10 text-primary" },
  { value: "update", label: "🚀 Update", color: "bg-blue-500/10 text-blue-400" },
  { value: "notice", label: "💬 Notice", color: "bg-amber-500/10 text-amber-400" },
];

const AdminAnnouncements = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newAnn, setNewAnn] = useState({
    title: "",
    message: "",
    type: "notice",
    display_interval: 30,
    display_duration: 8,
  });

  const fetch_ = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setAnnouncements(data as Announcement[]);
    setLoading(false);
  };

  useEffect(() => { fetch_(); }, []);

  const handleAdd = async () => {
    if (!newAnn.title || !newAnn.message) { toast.error("Title and message required"); return; }
    setAdding(true);
    const { error } = await supabase.from("announcements").insert({
      title: newAnn.title,
      message: newAnn.message,
      type: newAnn.type,
      display_interval: newAnn.display_interval,
      display_duration: newAnn.display_duration,
      is_active: true,
    } as any);
    if (error) toast.error(error.message);
    else {
      toast.success("Announcement created!");
      setNewAnn({ title: "", message: "", type: "notice", display_interval: 30, display_duration: 8 });
      fetch_();
    }
    setAdding(false);
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from("announcements").update({ is_active: !current } as any).eq("id", id);
    toast.success(current ? "Announcement hidden" : "Announcement visible");
    fetch_();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this announcement?")) return;
    await supabase.from("announcements").delete().eq("id", id);
    toast.success("Announcement deleted");
    fetch_();
  };

  const updateField = async (id: string, field: string, value: any) => {
    await supabase.from("announcements").update({ [field]: value } as any).eq("id", id);
    fetch_();
  };

  return (
    <div className="space-y-6">
      {/* Create new */}
      <div className="rounded-xl bg-secondary border border-border p-6">
        <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
          <Plus size={16} className="text-primary" /> New Announcement
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs">Title</Label>
            <Input value={newAnn.title} onChange={e => setNewAnn(p => ({ ...p, title: e.target.value }))} placeholder="🔥 Special Offer" className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">Type</Label>
            <select
              value={newAnn.type}
              onChange={e => setNewAnn(p => ({ ...p, type: e.target.value }))}
              className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              {TYPE_OPTIONS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <Label className="text-xs">Message</Label>
            <Textarea value={newAnn.message} onChange={e => setNewAnn(p => ({ ...p, message: e.target.value }))} placeholder="Get 20% off on all products!" className="mt-1" rows={2} />
          </div>
          <div>
            <Label className="text-xs">Show Interval (seconds)</Label>
            <Input type="number" value={newAnn.display_interval} onChange={e => setNewAnn(p => ({ ...p, display_interval: parseInt(e.target.value) || 30 }))} className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">Display Duration (seconds)</Label>
            <Input type="number" value={newAnn.display_duration} onChange={e => setNewAnn(p => ({ ...p, display_duration: parseInt(e.target.value) || 8 }))} className="mt-1" />
          </div>
        </div>
        <button
          onClick={handleAdd}
          disabled={adding}
          className="mt-4 flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {adding ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Create Announcement
        </button>
      </div>

      {/* List */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          {announcements.filter(a => a.is_active).length} active / {announcements.length} total
        </span>
        <button onClick={fetch_} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20"><Loader2 className="animate-spin text-primary mx-auto" size={32} /></div>
      ) : (
        <div className="space-y-3">
          {announcements.map(a => (
            <div key={a.id} className={`rounded-xl border p-4 ${a.is_active ? "bg-secondary border-border" : "bg-destructive/5 border-destructive/20 opacity-60"}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <Megaphone size={14} className="text-primary shrink-0" />
                    <p className="text-sm font-semibold">{a.title}</p>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${TYPE_OPTIONS.find(t => t.value === a.type)?.color || ""}`}>
                      {a.type}
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${a.is_active ? "bg-green-500/10 text-green-400" : "bg-destructive/10 text-destructive"}`}>
                      {a.is_active ? "Active" : "Hidden"}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{a.message}</p>
                  <div className="flex items-center gap-4 mt-2 text-[10px] text-muted-foreground/60">
                    <span>Interval: {a.display_interval}s</span>
                    <span>Duration: {a.display_duration}s</span>
                    <span>{new Date(a.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleActive(a.id, a.is_active)}
                    className={`p-1.5 rounded-md transition-colors ${a.is_active ? "hover:bg-yellow-500/10 text-muted-foreground hover:text-yellow-400" : "hover:bg-green-500/10 text-muted-foreground hover:text-green-400"}`}
                    title={a.is_active ? "Hide" : "Show"}
                  >
                    {a.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                  <button
                    onClick={() => handleDelete(a.id)}
                    className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {announcements.length === 0 && (
            <div className="text-center py-20 text-muted-foreground">No announcements yet. Create one above!</div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminAnnouncements;
