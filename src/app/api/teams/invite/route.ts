import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { CURRENT_USER } from "@/lib/types";

export async function POST(request: NextRequest) {
  const user = CURRENT_USER;
  const body = (await request.json()) as { teamId?: string; email?: string; role?: string };
  const teamId = body.teamId?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() ?? "";
  const role = body.role?.trim() || "member";

  if (!teamId || !email) {
    return NextResponse.json({ error: "Team and email are required" }, { status: 400 });
  }

  const { data: team, error: teamError } = await supabaseAdmin
    .from("teams")
    .select("*")
    .eq("id", teamId)
    .eq("owner_id", user.id)
    .single();

  if (teamError || !team) {
    return NextResponse.json(
      { error: "Team not found or you do not have permission to invite" },
      { status: 403 },
    );
  }

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: invitation, error: invitationError } = await supabaseAdmin
    .from("team_invitations")
    .insert({
      team_id: team.id,
      email,
      role,
      invited_by: user.id,
      token,
      expires_at: expiresAt,
    })
    .select("id, token")
    .single();

  if (invitationError || !invitation) {
    return NextResponse.json({ error: "Failed to create invitation" }, { status: 500 });
  }

  return NextResponse.json({ invitation });
}
