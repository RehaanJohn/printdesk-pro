'use client'

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { getMyTeams } from '@/lib/team-collaboration'

interface Team {
    id: string
    name: string
    owner_id: string
}

interface TeamSelectorProps {
    onTeamChange?: (teamId: string) => void
    defaultTeamId?: string
}

export function TeamSelector({ onTeamChange, defaultTeamId }: TeamSelectorProps) {
    const [selectedTeam, setSelectedTeam] = useState<string>(defaultTeamId || '')
    const getMyTeamsFn = useServerFn(getMyTeams)

    const { data, isLoading } = useQuery({
        queryKey: ['user-teams'],
        queryFn: async () => {
            return getMyTeamsFn() as Promise<{ teams: Team[] }>
        },
    })

    const handleChange = (teamId: string) => {
        setSelectedTeam(teamId)
        onTeamChange?.(teamId)
    }

    if (isLoading) {
        return <Skeleton className="h-10 w-40" />
    }

    return (
        <Select value={selectedTeam} onValueChange={handleChange}>
            <SelectTrigger className="w-40">
                <SelectValue placeholder="Select a team" />
            </SelectTrigger>
            <SelectContent>
                {data?.teams.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                        {team.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    )
}
