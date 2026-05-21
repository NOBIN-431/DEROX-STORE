import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, RefreshCw, ShieldCheck, UserCog, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Role = "admin" | "user";

interface RoleRow {
  id: string;
  user_id: string;
  role: Role;
  email?: string;
  full_name?: string;
}

interface ProfileRow {
  user_id: string;
  email: string;
  full_name: string;
}

const AdminRoles = () => {
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [newRole, setNewRole] = useState<{ email: string; role: Role }>({
    email: "",
    role: "admin",
  });

  const fetchAll = async () => {
    setLoading(true);
    const [rolesRes, profilesRes] = await Promise.all([
      supabase.from("user_roles").select("*").order("role"),
      supabase.from("profiles").select("user_id,email,full_name"),
    ]);

    const profMap = new Map<string, ProfileRow>();
    (profilesRes.data || []).forEach((p: any) => profMap.set(p.user_id, p));
    setProfiles((profilesRes.data || []) as ProfileRow[]);

    const merged = ((rolesRes.data || []) as any[]).map((r) => ({
      ...r,
      email: profMap.get(r.user_id)?.email,
      full_name: profMap.get(r.user_id)?.full_name,
    }));
    setRoles(merged);
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleAdd = async () => {
    const email = newRole.email.trim().toLowerCase();
    if (!email) {
      toast.error("Email is required");
      return;
    }
    setAdding(true);

    const profile = profiles.find((p) => p.email.toLowerCase() === email);
    if (!profile) {
      toast.error("No user found with that email. They must register first.");
      setAdding(false);
      return;
    }

    // Check if role already exists
    const exists = roles.find(
      (r) => r.user_id === profile.user_id && r.role === newRole.role,
    );
    if (exists) {
      toast.error(`User already has the ${newRole.role} role`);
      setAdding(false);
      return;
    }

    const { error } = await supabase
      .from("user_roles")
      .insert({ user_id: profile.user_id, role: newRole.role } as any);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success(`Granted ${newRole.role} role to ${email}`);
      setNewRole({ email: "", role: "admin" });
      fetchAll();
    }
    setAdding(false);
  };

  const handleRemove = async (row: RoleRow) => {
    if (
      !confirm(
        `Remove "${row.role}" role from ${row.email || row.user_id}?`,
      )
    )
      return;
    const { error } = await supabase
      .from("user_roles")
      .delete()
      .eq("id", row.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Role removed");
      fetchAll();
    }
  };

  const filtered = roles.filter((r) => {
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      r.email?.toLowerCase().includes(q) ||
      r.full_name?.toLowerCase().includes(q) ||
      r.user_id.toLowerCase().includes(q) ||
      r.role.toLowerCase().includes(q)
    );
  });

  const adminCount = roles.filter((r) => r.role === "admin").length;

  return (
    <div className="space-y-6">
      {/* Add new role — styled like "Add New Product" */}
      <div className="rounded-xl bg-secondary border border-border p-6">
        <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
          <Plus size={18} className="text-primary" /> Grant Role to User
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground">User Email</Label>
            <Input
              value={newRole.email}
              onChange={(e) =>
                setNewRole((p) => ({ ...p, email: e.target.value }))
              }
              placeholder="user@example.com"
              className="bg-background border-border"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Role</Label>
            <select
              value={newRole.role}
              onChange={(e) =>
                setNewRole((p) => ({ ...p, role: e.target.value as Role }))
              }
              className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>
        </div>
        <button
          onClick={handleAdd}
          disabled={adding}
          className="mt-4 flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all disabled:opacity-50"
        >
          {adding ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Plus size={16} />
          )}
          Grant Role
        </button>
        <p className="mt-3 text-xs text-muted-foreground">
          The user must have already signed up. Email is matched against
          registered profiles.
        </p>
      </div>

      {/* Filter / refresh bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email, name, role…"
            className="pl-9 bg-background border-border"
          />
        </div>
        <span className="text-sm text-muted-foreground">
          {adminCount} admin{adminCount === 1 ? "" : "s"} / {roles.length} total
          role{roles.length === 1 ? "" : "s"}
        </span>
        <button
          onClick={fetchAll}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      {/* Role list */}
      {loading ? (
        <div className="text-center py-20">
          <Loader2
            className="animate-spin text-primary mx-auto"
            size={32}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => {
            const isAdmin = r.role === "admin";
            return (
              <div
                key={r.id}
                className="rounded-xl border border-border bg-secondary p-4 flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`shrink-0 h-10 w-10 rounded-lg flex items-center justify-center ${
                      isAdmin
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {isAdmin ? (
                      <ShieldCheck size={18} />
                    ) : (
                      <UserCog size={18} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold truncate">
                        {r.full_name || "Unknown"}
                      </p>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                          isAdmin
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {r.role}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {r.email || "—"}
                    </p>
                    <p className="text-[10px] text-muted-foreground/60 mt-0.5 font-mono truncate">
                      {r.user_id}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleRemove(r)}
                  className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive shrink-0"
                  title="Remove role"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center py-20 text-muted-foreground text-sm">
              {search ? "No matches found" : "No roles assigned yet"}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminRoles;
