import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, Plus, Edit, Trash2, Palette } from 'lucide-react';

interface TeamManagementProps {
  isAdmin: boolean;
  currentUser?: {
    id: string;
    fullName: string;
    role: string;
    teamId?: string;
  };
}

// todo: remove mock functionality
const mockTeams = [
  { id: '1', name: 'Frontend Team', description: 'UI/UX Development', color: 'blue', memberCount: 5 },
  { id: '2', name: 'Backend Team', description: 'API & Database Development', color: 'green', memberCount: 4 },
  { id: '3', name: 'Design Team', description: 'Product Design & Research', color: 'purple', memberCount: 3 },
  { id: '4', name: 'QA Team', description: 'Quality Assurance & Testing', color: 'orange', memberCount: 2 },
];

const teamColors = [
  { value: 'blue', label: 'Blue', class: 'bg-blue-500' },
  { value: 'green', label: 'Green', class: 'bg-green-500' },
  { value: 'purple', label: 'Purple', class: 'bg-purple-500' },
  { value: 'orange', label: 'Orange', class: 'bg-orange-500' },
  { value: 'red', label: 'Red', class: 'bg-red-500' },
  { value: 'teal', label: 'Teal', class: 'bg-teal-500' },
];

export default function TeamManagement({ isAdmin, currentUser }: TeamManagementProps) {
  const [teams, setTeams] = useState(mockTeams);
  const [isCreating, setIsCreating] = useState(false);
  const [editingTeam, setEditingTeam] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: 'blue',
  });

  const handleCreateTeam = () => {
    setIsCreating(true);
    console.log('Creating team:', formData); // todo: remove mock functionality
    
    // todo: remove mock functionality - replace with actual API call
    setTimeout(() => {
      const newTeam = {
        id: Date.now().toString(),
        ...formData,
        memberCount: 0,
      };
      setTeams(prev => [...prev, newTeam]);
      setFormData({ name: '', description: '', color: 'blue' });
      setIsCreating(false);
    }, 1000);
  };

  const handleEditTeam = (teamId: string) => {
    const team = teams.find(t => t.id === teamId);
    if (team) {
      setFormData({
        name: team.name,
        description: team.description,
        color: team.color,
      });
      setEditingTeam(teamId);
    }
  };

  const handleUpdateTeam = () => {
    console.log('Updating team:', editingTeam, formData); // todo: remove mock functionality
    
    setTeams(prev => prev.map(team => 
      team.id === editingTeam 
        ? { ...team, ...formData }
        : team
    ));
    setEditingTeam(null);
    setFormData({ name: '', description: '', color: 'blue' });
  };

  const handleDeleteTeam = (teamId: string) => {
    if (confirm('Are you sure you want to delete this team? This action cannot be undone.')) {
      console.log('Deleting team:', teamId); // todo: remove mock functionality
      setTeams(prev => prev.filter(team => team.id !== teamId));
    }
  };

  return (
    <div className="space-y-6">
      {/* Create/Edit Team Form */}
      <Card className="bg-white dark:bg-gray-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            {editingTeam ? 'Edit Team' : 'Create New Team'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="team-name">Team Name</Label>
              <Input
                id="team-name"
                placeholder="Frontend Team"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                data-testid="input-team-name"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <Palette className="h-4 w-4" />
                Team Color
              </Label>
              <Select
                value={formData.color}
                onValueChange={(value) => setFormData(prev => ({ ...prev, color: value }))}
              >
                <SelectTrigger data-testid="select-team-color">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {teamColors.map((color) => (
                    <SelectItem key={color.value} value={color.value}>
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full ${color.class}`}></div>
                        {color.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="team-description">Description</Label>
            <Textarea
              id="team-description"
              placeholder="Brief description of the team's responsibilities..."
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              data-testid="textarea-team-description"
            />
          </div>

          <div className="flex gap-2">
            <Button
              onClick={editingTeam ? handleUpdateTeam : handleCreateTeam}
              disabled={isCreating || !formData.name}
              data-testid="button-save-team"
            >
              {isCreating ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating...
                </div>
              ) : editingTeam ? (
                'Update Team'
              ) : (
                'Create Team'
              )}
            </Button>
            
            {editingTeam && (
              <Button
                variant="outline"
                onClick={() => {
                  setEditingTeam(null);
                  setFormData({ name: '', description: '', color: 'blue' });
                }}
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Teams List */}
      <Card className="bg-white dark:bg-gray-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Existing Teams ({teams.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((team) => (
              <Card key={team.id} className="hover:shadow-md transition-shadow border-l-4 border-l-team-alpha" data-testid={`team-card-${team.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full bg-team-${team.color}`}></div>
                      <h3 className="font-semibold" data-testid={`team-name-${team.id}`}>{team.name}</h3>
                    </div>
                    {isAdmin && (
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditTeam(team.id)}
                          data-testid={`button-edit-${team.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteTeam(team.id)}
                          className="text-red-600 hover:text-red-700"
                          data-testid={`button-delete-${team.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  <p className="text-sm text-muted-foreground mb-3" data-testid={`team-description-${team.id}`}>
                    {team.description}
                  </p>
                  
                  <Badge variant="outline" className="gap-1" data-testid={`team-members-${team.id}`}>
                    <Users className="h-3 w-3" />
                    {team.memberCount} members
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>

          {teams.length === 0 && (
            <div className="text-center py-8">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-muted-foreground">No teams created yet</p>
              <p className="text-sm text-muted-foreground mt-1">Create your first team to get started</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}