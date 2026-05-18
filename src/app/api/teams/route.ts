import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { CURRENT_USER } from "@/lib/types";

export async function GET() {
  const user = CURRENT_USER;

  const { data: ownedTeams, error: ownedTeamsError } = await supabaseAdmin
    .from("teams")
    .select("*")
    .eq("owner_id", user.id);

  if (ownedTeamsError) {
    return NextResponse.json({ error: "Failed to load teams" }, { status: 500 });
  }

  const { data: memberships, error: membershipError } = await supabaseAdmin
    .from("team_members")
    .select("team_id")
    .eq("user_id", user.id);

  if (membershipError) {
    return NextResponse.json({ error: "Failed to load team memberships" }, { status: 500 });
  }

  const memberTeamIds = Array.from(new Set((memberships ?? []).map((m) => m.team_id)));

  const { data: memberTeams, error: memberTeamsError } = memberTeamIds.length
    ? await supabaseAdmin.from("teams").select("*").in("id", memberTeamIds)
    : { data: [], error: null };

  if (memberTeamsError) {
    return NextResponse.json({ error: "Failed to load member teams" }, { status: 500 });
  }

  const teamMap = new Map();
  for (const team of ownedTeams ?? []) teamMap.set(team.id, team);
  for (const team of memberTeams ?? []) teamMap.set(team.id, team);

  return NextResponse.json({ teams: Array.from(teamMap.values()) });
}

export async function POST(request: NextRequest) {
  const user = CURRENT_USER;
  const body = (await request.json()) as { name?: string };
  const teamName = body.name?.trim() ?? "";

  if (!teamName) {
    return NextResponse.json({ error: "Team name is required" }, { status: 400 });
  }

  const { data: team, error: teamError } = await supabaseAdmin
    .from("teams")
    .insert({
      name: teamName,
      owner_id: user.id,
    })
    .select("*")
    .single();

  if (teamError || !team) {
    return NextResponse.json({ error: "Failed to create team" }, { status: 500 });
  }

  const { error: memberError } = await supabaseAdmin.from("team_members").insert({
    team_id: team.id,
    user_id: user.id,
    user_email: user.email,
    role: "owner",
  });

  if (memberError) {
    return NextResponse.json({ error: "Failed to register team owner" }, { status: 500 });
  }

  return NextResponse.json({ team });
}
