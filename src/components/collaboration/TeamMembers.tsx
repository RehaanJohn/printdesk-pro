'use client'

import { useQuery } from '@tanstack/react-query'
import { useServerFn } from '@tanstack/react-start'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { getTeamMembers } from '@/lib/team-collaboration'

interface TeamMember {
    id: string
    user_id: string
    user_email: string
    role: string
    joined_at: string
}

interface TeamMembersProps {
    teamId: string
}

export function TeamMembers({ teamId }: TeamMembersProps) {
    const getTeamMembersFn = useServerFn(getTeamMembers)

    const { data: members, isLoading } = useQuery({
        queryKey: ['team-members', teamId],
        queryFn: async () => {
            return getTeamMembersFn({ data: { teamId } }) as Promise<{ members: TeamMember[] }>
        },
    })

    if (isLoading) {
        return (
            <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </div>
        )
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Joined</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {members?.members.map((member) => (
                    <TableRow key={member.id}>
                        <TableCell>{member.user_email || 'Unknown'}</TableCell>
                        <TableCell>
                            <Badge variant="outline" className="capitalize">
                                {member.role}
                            </Badge>
                        </TableCell>
                        <TableCell>
                            {new Date(member.joined_at).toLocaleDateString()}
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
}
