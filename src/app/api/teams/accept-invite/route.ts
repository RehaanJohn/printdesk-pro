import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { CURRENT_USER } from "@/lib/types";

export async function POST(request: NextRequest) {
  const user = CURRENT_USER;
  const body = (await request.json()) as { token?: string };
  const token = body.token?.trim() ?? "";

  if (!token) {
    return NextResponse.json({ error: "Invitation token is required" }, { status: 400 });
  }

  const { data: invitation, error: invitationError } = await supabaseAdmin
    .from("team_invitations")
    .select("*")
    .eq("token", token)
    .eq("email", user.email)
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .single();

  if (invitationError || !invitation) {
    return NextResponse.json({ error: "Invalid or expired invitation" }, { status: 400 });
  }

  const { error: memberError } = await supabaseAdmin.from("team_members").insert({
    team_id: invitation.team_id,
    user_id: user.id,
    user_email: user.email,
    role: invitation.role,
  });

  if (memberError) {
    return NextResponse.json({ error: "Failed to add team member" }, { status: 500 });
  }

  const { error: updateError } = await supabaseAdmin
    .from("team_invitations")
    .update({
      accepted_at: new Date().toISOString(),
      accepted_by: user.id,
    })
    .eq("id", invitation.id);

  if (updateError) {
    return NextResponse.json({ error: "Failed to finalize invitation" }, { status: 500 });
  }

  return NextResponse.json({ teamId: invitation.team_id });
}
