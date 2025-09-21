import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, UserPlus, Key, Mail, User, Shield, Eye, EyeOff } from 'lucide-react';

interface UserCreationProps {
  currentUser?: {
    id: string;
    fullName: string;
    role: string;
    teamId?: string;
  };
}

// todo: remove mock functionality
const mockTeams = [
  { id: '1', name: 'Frontend Team', color: 'blue' },
  { id: '2', name: 'Backend Team', color: 'green' },
  { id: '3', name: 'Design Team', color: 'purple' },
  { id: '4', name: 'QA Team', color: 'orange' },
];

export default function UserCreation({ currentUser }: UserCreationProps) {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    fullName: '',
    teamId: '',
    role: 'user',
    designation: '',
  });
  
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const generatePassword = () => {
    // Generate a secure random password
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$%&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setGeneratedPassword(password);
    console.log('Password generated'); // todo: remove mock functionality
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    
    // todo: remove mock functionality - replace with actual API call
    console.log('Creating user:', { ...formData, password: generatedPassword });
    
    setTimeout(() => {
      setIsCreating(false);
      // Reset form
      setFormData({
        username: '',
        email: '',
        fullName: '',
        teamId: '',
        role: 'user',
        designation: '',
      });
      setGeneratedPassword('');
    }, 2000);
  };

  const selectedTeam = mockTeams.find(team => team.id === formData.teamId);

  return (
    <Card className="bg-white dark:bg-gray-800">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="h-5 w-5" />
          Create New User Account
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Generate login credentials for team members with team assignments
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* User Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fullName" className="flex items-center gap-1">
                <User className="h-4 w-4" />
                Full Name
              </Label>
              <Input
                id="fullName"
                placeholder="John Doe"
                value={formData.fullName}
                onChange={(e) => setFormData(prev => ({ ...prev, fullName: e.target.value }))}
                data-testid="input-full-name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="username" className="flex items-center gap-1">
                <User className="h-4 w-4" />
                Username
              </Label>
              <Input
                id="username"
                placeholder="john.doe"
                value={formData.username}
                onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                data-testid="input-username"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-1">
                <Mail className="h-4 w-4" />
                Email (Optional)
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="john.doe@company.com"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                data-testid="input-email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="designation">Job Title</Label>
              <Input
                id="designation"
                placeholder="Software Developer"
                value={formData.designation}
                onChange={(e) => setFormData(prev => ({ ...prev, designation: e.target.value }))}
                data-testid="input-designation"
              />
            </div>
          </div>

          {/* Team Assignment */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <Shield className="h-4 w-4" />
              Team Assignment
            </Label>
            <Select
              value={formData.teamId}
              onValueChange={(value) => setFormData(prev => ({ ...prev, teamId: value }))}
            >
              <SelectTrigger data-testid="select-team">
                <SelectValue placeholder="Select a team for this user" />
              </SelectTrigger>
              <SelectContent>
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
            {selectedTeam && (
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="gap-1">
                  <div className={`w-2 h-2 rounded-full bg-team-${selectedTeam.color}`}></div>
                  {selectedTeam.name}
                </Badge>
              </div>
            )}
          </div>

          {/* Role Assignment */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <Shield className="h-4 w-4" />
              User Role
            </Label>
            <Select
              value={formData.role}
              onValueChange={(value) => setFormData(prev => ({ ...prev, role: value }))}
            >
              <SelectTrigger data-testid="select-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Regular User</SelectItem>
                <SelectItem value="team_lead">Team Lead</SelectItem>
                {currentUser?.role === 'admin' && (
                  <SelectItem value="admin">Administrator</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Password Generation */}
          <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-1">
                <Key className="h-4 w-4" />
                Login Credentials
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={generatePassword}
                data-testid="button-generate-password"
              >
                Generate Password
              </Button>
            </div>
            
            {generatedPassword && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={generatedPassword}
                    readOnly
                    className="font-mono"
                    data-testid="input-generated-password"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowPassword(!showPassword)}
                    data-testid="button-toggle-password"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Share this password securely with the user. It cannot be recovered.</span>
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isCreating || !generatedPassword || !formData.fullName || !formData.username || !formData.teamId}
            className="w-full"
            data-testid="button-create-user"
          >
            {isCreating ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Creating User...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4" />
                Create User Account
              </div>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}