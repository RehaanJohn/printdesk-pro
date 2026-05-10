import { useEffect, useState } from "react";
import { Bell, Users, Info, Plus } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { CURRENT_USER } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TeamInviteForm } from "@/components/collaboration/TeamInviteForm";
import { TeamMembers } from "@/components/collaboration/TeamMembers";
import { TeamSelector } from "@/components/collaboration/TeamSelector";
import { createTeam } from "@/lib/team-collaboration";
import { toast } from "@/lib/toast";

const COLLABORATORS = [
  { name: "Studio Operator", role: "Owner", initials: "SO" },
  { name: "Ravi K.", role: "Print floor", initials: "RK" },
  { name: "Meera S.", role: "Design", initials: "MS" },
];

const NOTIF_KEY = "printdesk:notifications";

export function SettingsPage() {
  const [notifs, setNotifs] = useState(true);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [newTeamName, setNewTeamName] = useState("");
  const queryClient = useQueryClient();
  const createTeamFn = useServerFn(createTeam);

  const { mutate: handleCreateTeam, isPending: isCreatingTeam } = useMutation({
    mutationFn: async (name: string) => createTeamFn({ data: { name } }),
    onSuccess: (result) => {
      toast.success("Team created successfully");
      setNewTeamName("");
      setSelectedTeamId(result.team.id);
      queryClient.invalidateQueries({ queryKey: ["user-teams"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to create team");
    },
  });

  useEffect(() => {
    const v = localStorage.getItem(NOTIF_KEY);
    if (v !== null) setNotifs(v === "true");
  }, []);

  const toggle = () => {
    const next = !notifs;
    setNotifs(next);
    localStorage.setItem(NOTIF_KEY, String(next));
  };

  return (
    <AppShell>
      <PageHeader
        title="Settings"
        subtitle="Workspace preferences and team."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="pd-card p-5 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Users className="size-4 text-primary" />
            Team Workspace
          </div>

          <div className="space-y-3 rounded-xl border border-border/70 bg-muted/20 p-4">
            <div className="text-sm font-medium">Create a new team</div>
            <div className="flex gap-2">
              <Input
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="Design Studio"
              />
              <Button
                onClick={() => handleCreateTeam(newTeamName)}
                disabled={isCreatingTeam || !newTeamName.trim()}
              >
                <Plus className="size-4" />
                Create
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">Select team</div>
            <TeamSelector
              defaultTeamId={selectedTeamId}
              onTeamChange={setSelectedTeamId}
            />
          </div>

          {selectedTeamId ? (
            <div className="space-y-4 rounded-xl border border-border/70 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium">Invite collaborators</div>
                  <div className="text-xs text-muted-foreground">
                    Send an invitation to join this workspace.
                  </div>
                </div>
                <TeamInviteForm
                  teamId={selectedTeamId}
                  onInviteSent={() => queryClient.invalidateQueries({ queryKey: ["team-members", selectedTeamId] })}
                />
              </div>
              <TeamMembers teamId={selectedTeamId} />
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">
              Create or select a team to manage invitations and members.
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="pd-card p-5">
            <div className="flex items-center gap-2 mb-4 text-sm font-semibold">
              <Bell className="size-4 text-primary" />
              Notifications
            </div>
            <label className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm">Realtime order alerts</div>
                <div className="text-xs text-muted-foreground">
                  Toast when new orders arrive.
                </div>
              </div>
              <button
                onClick={toggle}
                className={[
                  "relative w-11 h-6 rounded-full transition-colors",
                  notifs ? "bg-primary" : "bg-muted",
                ].join(" ")}
                aria-pressed={notifs}
              >
                <span
                  className={[
                    "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",
                    notifs ? "translate-x-5" : "translate-x-0.5",
                  ].join(" ")}
                />
              </button>
            </label>
          </div>

          <div className="pd-card p-5">
            <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
              <Info className="size-4 text-primary" />
              About
            </div>
            <div className="text-sm text-muted-foreground leading-relaxed">
              <span className="text-foreground font-medium">PrintDesk</span> —
              an industrial control panel for 3D printing studios. Built in
              Chennai for daily print-floor ops, pricing, and content.
            </div>
            <div className="mt-3 font-mono text-[11px] text-muted-foreground">
              v0.1.0 · pre-auth build
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
