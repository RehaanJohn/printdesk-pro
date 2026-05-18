export type TeamRow = {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
  updated_at: string;
};

export type TeamMemberRow = {
  id: string;
  team_id: string;
  user_id: string;
  user_email: string;
  role: string;
  joined_at: string;
};

async function apiRequest<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || "Request failed");
  }
  return payload;
}

export function getMyTeams() {
  return apiRequest<{ teams: TeamRow[] }>("/api/teams");
}

export function createTeam(data: { name: string }) {
  return apiRequest<{ team: TeamRow }>("/api/teams", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function sendTeamInvitation(data: { teamId: string; email: string; role: string }) {
  return apiRequest<{ invitation: { id: string; token: string } }>("/api/teams/invite", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function acceptTeamInvitation(data: { token: string }) {
  return apiRequest<{ teamId: string }>("/api/teams/accept-invite", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getTeamMembers(teamId: string) {
  return apiRequest<{ members: TeamMemberRow[] }>(`/api/teams/${teamId}/members`);
}
