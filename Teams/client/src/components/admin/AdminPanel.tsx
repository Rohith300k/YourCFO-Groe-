import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, UserPlus, Shield, Settings, Eye, EyeOff } from 'lucide-react';
import TeamManagement from './TeamManagement';
import UserCreation from './UserCreation';
import TeamMembersList from './TeamMembersList';

interface AdminPanelProps {
  currentUser?: {
    id: string;
    fullName: string;
    role: string;
    teamId?: string;
  };
}

export default function AdminPanel({ currentUser }: AdminPanelProps) {
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [showAdminTools, setShowAdminTools] = useState(false);

  const isAdmin = currentUser?.role === 'admin';
  const isTeamLead = currentUser?.role === 'team_lead';

  if (!isAdmin && !isTeamLead) {
    return (
      <Card className="bg-white dark:bg-gray-800">
        <CardContent className="p-8 text-center">
          <Shield className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p className="text-muted-foreground">Access denied. Admin privileges required.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border-admin-primary/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle className="flex items-center gap-2">
                  Admin Panel
                  <Badge variant="secondary" className="bg-primary/10 text-primary">
                    {isAdmin ? 'Super Admin' : 'Team Lead'}
                  </Badge>
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Manage teams, create user accounts, and control access permissions
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowAdminTools(!showAdminTools)}
              className="gap-2"
              data-testid="toggle-admin-tools"
            >
              {showAdminTools ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showAdminTools ? 'Hide Tools' : 'Show Tools'}
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Admin Tools */}
      {showAdminTools && (
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid w-full grid-cols-3 lg:grid-cols-3">
            <TabsTrigger value="users" data-testid="tab-users">
              <UserPlus className="h-4 w-4 mr-2" />
              Create Users
            </TabsTrigger>
            <TabsTrigger value="teams" data-testid="tab-teams">
              <Users className="h-4 w-4 mr-2" />
              Manage Teams
            </TabsTrigger>
            <TabsTrigger value="members" data-testid="tab-members">
              <Settings className="h-4 w-4 mr-2" />
              Team Members
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="mt-6">
            <UserCreation currentUser={currentUser} />
          </TabsContent>

          <TabsContent value="teams" className="mt-6">
            <TeamManagement 
              isAdmin={isAdmin} 
              currentUser={currentUser}
            />
          </TabsContent>

          <TabsContent value="members" className="mt-6">
            <TeamMembersList 
              currentUser={currentUser}
              selectedTeam={selectedTeam}
              onTeamSelect={setSelectedTeam}
            />
          </TabsContent>
        </Tabs>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-600" data-testid="stat-total-users">12</p>
                <p className="text-sm text-muted-foreground">Total Users</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-50 rounded-lg">
                <Shield className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-green-600" data-testid="stat-active-teams">4</p>
                <p className="text-sm text-muted-foreground">Active Teams</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-50 rounded-lg">
                <UserPlus className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-purple-600" data-testid="stat-recent-logins">8</p>
                <p className="text-sm text-muted-foreground">Recent Logins</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}