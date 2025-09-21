import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Users, Settings, LogOut, Moon, Sun, Shield, UserCog, BarChart3, Clock } from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
  currentUser?: {
    id: string;
    fullName: string;
    role: string;
    teamId?: string;
    teamName?: string;
  };
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
}

export default function DashboardLayout({ 
  children, 
  currentUser, 
  activeTab, 
  onTabChange,
  onLogout 
}: DashboardLayoutProps) {
  const [isDarkMode, setIsDarkMode] = useState(false);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle('dark');
    console.log('Dark mode toggled:', !isDarkMode);
  };

  const isAdmin = currentUser?.role === 'admin';
  const isTeamLead = currentUser?.role === 'team_lead';

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return <Badge variant="destructive" className="gap-1"><Shield className="h-3 w-3" />Admin</Badge>;
      case 'team_lead':
        return <Badge variant="secondary" className="gap-1"><UserCog className="h-3 w-3" />Lead</Badge>;
      default:
        return <Badge variant="outline">User</Badge>;
    }
  };

  const navigationItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: BarChart3,
      description: 'Overview and metrics'
    },
    {
      id: 'team-progress',
      label: 'Team Progress',
      icon: Users,
      description: 'View team member progress'
    },
    {
      id: 'time-tracking',
      label: 'Time Tracking',
      icon: Clock,
      description: 'Log and manage time entries'
    },
  ];

  // Add admin panel for admins and team leads
  if (isAdmin || isTeamLead) {
    navigationItems.push({
      id: 'admin',
      label: 'Admin Panel',
      icon: Settings,
      description: 'Manage users and teams'
    });
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                TeamTracker
              </h1>
            </div>
          </div>

          {/* User Info & Controls */}
          <div className="flex items-center gap-4">
            {currentUser && (
              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium" data-testid="user-name">{currentUser.fullName}</p>
                  <div className="flex items-center gap-2">
                    {getRoleBadge(currentUser.role)}
                    {currentUser.teamName && (
                      <Badge variant="outline" className="text-xs">{currentUser.teamName}</Badge>
                    )}
                  </div>
                </div>
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                  {currentUser.fullName.charAt(0).toUpperCase()}
                </div>
              </div>
            )}

            <Separator orientation="vertical" className="h-8" />

            <Button
              variant="ghost"
              size="sm"
              onClick={toggleDarkMode}
              className="gap-2"
              data-testid="button-theme-toggle"
            >
              {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={onLogout}
              className="gap-2"
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="border-b bg-muted/50">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-1 py-2">
            {navigationItems.map((item) => (
              <Button
                key={item.id}
                variant={activeTab === item.id ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onTabChange(item.id)}
                className="gap-2 h-10"
                data-testid={`nav-${item.id}`}
              >
                <item.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </Button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
}