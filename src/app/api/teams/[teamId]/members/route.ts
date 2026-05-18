import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { TeamMemberRow } from "@/lib/team-collaboration";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  const { teamId: rawTeamId } = await params;
  const teamId = rawTeamId?.trim();

  if (!teamId) {
    return NextResponse.json({ error: "Team id is required" }, { status: 400 });
  }

  const { data: members, error } = await supabaseAdmin
    .from("team_members")
    .select("id, team_id, user_id, user_email, role, joined_at")
    .eq("team_id", teamId)
    .order("joined_at", { ascending: true })
    .returns<TeamMemberRow[]>();

  if (error) {
    return NextResponse.json({ error: "Failed to load team members" }, { status: 500 });
  }

  return NextResponse.json({ members: members ?? [] });
}
