import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Users, Search, Filter, UserCheck, UserX, Crown, Shield } from 'lucide-react';

interface TeamMembersListProps {
  currentUser?: {
    id: string;
    fullName: string;
    role: string;
    teamId?: string;
  };
  selectedTeam: string | null;
  onTeamSelect: (teamId: string | null) => void;
}

// todo: remove mock functionality
const mockTeams = [
  { id: '1', name: 'Frontend Team', color: 'blue' },
  { id: '2', name: 'Backend Team', color: 'green' },
  { id: '3', name: 'Design Team', color: 'purple' },
  { id: '4', name: 'QA Team', color: 'orange' },
];

const mockUsers = [
  { id: '1', fullName: 'John Doe', username: 'john.doe', email: 'john@company.com', role: 'user', teamId: '1', designation: 'Frontend Developer', isActive: true, lastLoginAt: new Date('2024-01-15') },
  { id: '2', fullName: 'Jane Smith', username: 'jane.smith', email: 'jane@company.com', role: 'team_lead', teamId: '1', designation: 'Senior Frontend Developer', isActive: true, lastLoginAt: new Date('2024-01-14') },
  { id: '3', fullName: 'Mike Johnson', username: 'mike.johnson', email: 'mike@company.com', role: 'user', teamId: '2', designation: 'Backend Developer', isActive: true, lastLoginAt: new Date('2024-01-13') },
  { id: '4', fullName: 'Sarah Wilson', username: 'sarah.wilson', email: 'sarah@company.com', role: 'admin', teamId: '2', designation: 'DevOps Engineer', isActive: false, lastLoginAt: new Date('2024-01-10') },
  { id: '5', fullName: 'Tom Brown', username: 'tom.brown', email: 'tom@company.com', role: 'user', teamId: '3', designation: 'UI/UX Designer', isActive: true, lastLoginAt: new Date('2024-01-15') },
];

export default function TeamMembersList({ currentUser, selectedTeam, onTeamSelect }: TeamMembersListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const isAdmin = currentUser?.role === 'admin';
  const isTeamLead = currentUser?.role === 'team_lead';

  // Filter users based on current user's permissions
  const getVisibleUsers = () => {
    let users = mockUsers;

    // Non-admins can only see their own team
    if (!isAdmin) {
      users = users.filter(user => user.teamId === currentUser?.teamId);
    }

    // Apply team filter
    if (selectedTeam) {
      users = users.filter(user => user.teamId === selectedTeam);
    }

    // Apply search filter
    if (searchTerm) {
      users = users.filter(user => 
        user.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply role filter
    if (roleFilter !== 'all') {
      users = users.filter(user => user.role === roleFilter);
    }

    // Apply status filter
    if (statusFilter === 'active') {
      users = users.filter(user => user.isActive);
    } else if (statusFilter === 'inactive') {
      users = users.filter(user => !user.isActive);
    }

    return users;
  };

  const toggleUserStatus = (userId: string) => {
    console.log('Toggling user status:', userId); // todo: remove mock functionality
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return <Badge variant="destructive" className="gap-1"><Crown className="h-3 w-3" />Admin</Badge>;
      case 'team_lead':
        return <Badge variant="secondary" className="gap-1"><Shield className="h-3 w-3" />Lead</Badge>;
      default:
        return <Badge variant="outline">User</Badge>;
    }
  };

  const getTeamBadge = (teamId: string) => {
    const team = mockTeams.find(t => t.id === teamId);
    if (!team) return null;
    
    return (
      <Badge variant="outline" className="gap-1">
        <div className={`w-2 h-2 rounded-full bg-team-${team.color}`}></div>
        {team.name}
      </Badge>
    );
  };

  const visibleUsers = getVisibleUsers();

  return (
    <Card className="bg-white dark:bg-gray-800">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Team Members ({visibleUsers.length})
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {isAdmin ? 'Manage all team members across the organization' : 'View and manage your team members'}
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search members..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-members"
              />
            </div>
          </div>
          
          {isAdmin && (
            <Select value={selectedTeam || 'all'} onValueChange={(value) => onTeamSelect(value === 'all' ? null : value)}>
              <SelectTrigger className="w-48" data-testid="select-team-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Teams</SelectItem>
                {mockTeams.map((team) => (
                  <SelectItem key={team.id} value={team.id}>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full bg-team-${team.color}`}></div>
                      {team.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-36" data-testid="select-role-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="team_lead">Team Lead</SelectItem>
              <SelectItem value="user">User</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36" data-testid="select-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Members List */}
        <div className="space-y-3">
          {visibleUsers.map((user) => (
            <Card key={user.id} className={`p-4 hover:shadow-md transition-shadow ${!user.isActive ? 'opacity-60' : ''}`} data-testid={`member-card-${user.id}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                      {user.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div className={`absolute -bottom-1 -right-1 w-4 h-4 ${user.isActive ? 'bg-green-500' : 'bg-gray-500'} rounded-full border-2 border-white dark:border-gray-800`}></div>
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold" data-testid={`member-name-${user.id}`}>{user.fullName}</h3>
                      {getRoleBadge(user.role)}
                      {getTeamBadge(user.teamId)}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span data-testid={`member-username-${user.id}`}>@{user.username}</span>
                      {user.email && <span data-testid={`member-email-${user.id}`}>{user.email}</span>}
                      {user.designation && <span data-testid={`member-designation-${user.id}`}>{user.designation}</span>}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Last login: {user.lastLoginAt.toLocaleDateString()}
                    </div>
                  </div>
                </div>

                {(isAdmin || (isTeamLead && user.teamId === currentUser?.teamId)) && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleUserStatus(user.id)}
                      className={user.isActive ? 'text-red-600 hover:text-red-700' : 'text-green-600 hover:text-green-700'}
                      data-testid={`button-toggle-status-${user.id}`}
                    >
                      {user.isActive ? (
                        <>
                          <UserX className="h-4 w-4 mr-1" />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-4 w-4 mr-1" />
                          Activate
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}

          {visibleUsers.length === 0 && (
            <div className="text-center py-8">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-muted-foreground">No team members found</p>
              <p className="text-sm text-muted-foreground mt-1">
                {searchTerm ? 'Try adjusting your search or filters' : 'Create some users to get started'}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}