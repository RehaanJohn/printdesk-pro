import { createServerFn } from '@tanstack/react-start'
import { supabaseAdmin } from '@/integrations/supabase/client.server'
import { CURRENT_USER } from '@/lib/types'

type TeamRow = {
    id: string
    name: string
    owner_id: string
    created_at: string
    updated_at: string
}

type TeamMemberRow = {
    id: string
    team_id: string
    user_id: string
    user_email: string
    role: string
    joined_at: string
}

function getCurrentUser() {
    return CURRENT_USER
}

export const getMyTeams = createServerFn({ method: 'GET' }).handler(async () => {
    const user = getCurrentUser()

    const { data: ownedTeams, error: ownedTeamsError } = await supabaseAdmin
        .from('teams')
        .select('*')
        .eq('owner_id', user.id)

    if (ownedTeamsError) {
        throw new Error('Failed to load teams')
    }

    const { data: memberships, error: membershipError } = await supabaseAdmin
        .from('team_members')
        .select('team_id')
        .eq('user_id', user.id)

    if (membershipError) {
        throw new Error('Failed to load team memberships')
    }

    const memberTeamIds = Array.from(
        new Set((memberships ?? []).map((membership) => membership.team_id)),
    )

    const { data: memberTeams, error: memberTeamsError } = memberTeamIds.length
        ? await supabaseAdmin.from('teams').select('*').in('id', memberTeamIds)
        : { data: [], error: null }

    if (memberTeamsError) {
        throw new Error('Failed to load member teams')
    }

    const teamMap = new Map<string, TeamRow>()
    for (const team of ownedTeams ?? []) teamMap.set(team.id, team)
    for (const team of memberTeams ?? []) teamMap.set(team.id, team)

    return { teams: Array.from(teamMap.values()) }
})

export const createTeam = createServerFn({ method: 'POST' })
    .inputValidator((data: { name: string }) => data)
    .handler(async ({ data }) => {
        const user = getCurrentUser()
        const teamName = data.name.trim()

        if (!teamName) {
            throw new Error('Team name is required')
        }

        const { data: team, error: teamError } = await supabaseAdmin
            .from('teams')
            .insert({
                name: teamName,
                owner_id: user.id,
            })
            .select()
            .single<TeamRow>()

        if (teamError || !team) {
            throw new Error('Failed to create team')
        }

        const { error: memberError } = await supabaseAdmin.from('team_members').insert({
            team_id: team.id,
            user_id: user.id,
            user_email: user.email,
            role: 'owner',
        })

        if (memberError) {
            throw new Error('Failed to register team owner')
        }

        return { team }
    })

export const sendTeamInvitation = createServerFn({ method: 'POST' })
    .inputValidator((data: { teamId: string; email: string; role: string }) => data)
    .handler(async ({ data }) => {
        const user = getCurrentUser()
        const teamId = data.teamId.trim()
        const email = data.email.trim().toLowerCase()
        const role = data.role.trim() || 'member'

        if (!teamId || !email) {
            throw new Error('Team and email are required')
        }

        const { data: team, error: teamError } = await supabaseAdmin
            .from('teams')
            .select('*')
            .eq('id', teamId)
            .eq('owner_id', user.id)
            .single<TeamRow>()

        if (teamError || !team) {
            throw new Error('Team not found or you do not have permission to invite')
        }

        const token = crypto.randomUUID()
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

        const { data: invitation, error: invitationError } = await supabaseAdmin
            .from('team_invitations')
            .insert({
                team_id: team.id,
                email,
                role,
                invited_by: user.id,
                token,
                expires_at: expiresAt,
            })
            .select()
            .single()

        if (invitationError || !invitation) {
            throw new Error('Failed to create invitation')
        }

        return { invitation }
    })

export const acceptTeamInvitation = createServerFn({ method: 'POST' })
    .inputValidator((data: { token: string }) => data)
    .handler(async ({ data }) => {
        const user = getCurrentUser()
        const token = data.token.trim()

        if (!token) {
            throw new Error('Invitation token is required')
        }

        const { data: invitation, error: invitationError } = await supabaseAdmin
            .from('team_invitations')
            .select('*')
            .eq('token', token)
            .eq('email', user.email)
            .is('accepted_at', null)
            .gt('expires_at', new Date().toISOString())
            .single()

        if (invitationError || !invitation) {
            throw new Error('Invalid or expired invitation')
        }

        const { error: memberError } = await supabaseAdmin.from('team_members').insert({
            team_id: invitation.team_id,
            user_id: user.id,
            user_email: user.email,
            role: invitation.role,
        })

        if (memberError) {
            throw new Error('Failed to add team member')
        }

        const { error: updateError } = await supabaseAdmin
            .from('team_invitations')
            .update({
                accepted_at: new Date().toISOString(),
                accepted_by: user.id,
            })
            .eq('id', invitation.id)

        if (updateError) {
            throw new Error('Failed to finalize invitation')
        }

        return { teamId: invitation.team_id }
    })

export const getTeamMembers = createServerFn({ method: 'GET' })
    .inputValidator((data: { teamId: string }) => data)
    .handler(async ({ data }) => {
        const teamId = data.teamId.trim()

        if (!teamId) {
            throw new Error('Team id is required')
        }

        const { data: members, error } = await supabaseAdmin
            .from('team_members')
            .select('id, team_id, user_id, user_email, role, joined_at')
            .eq('team_id', teamId)
            .order('joined_at', { ascending: true })
            .returns<TeamMemberRow[]>()

        if (error) {
            throw new Error('Failed to load team members')
        }

        return { members: members ?? [] }
    })