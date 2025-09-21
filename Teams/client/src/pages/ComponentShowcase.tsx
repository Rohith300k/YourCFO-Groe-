import { Link } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  UserPlus, 
  Settings, 
  Shield, 
  LogIn,
  LayoutDashboard,
  Eye,
  TrendingUp
} from 'lucide-react';

const componentCategories = [
  {
    title: "Authentication & Layout",
    description: "Login system and main dashboard layout",
    items: [
      {
        title: "Login Form",
        description: "Secure authentication with role-based demo credentials",
        path: "/login",
        icon: LogIn,
        color: "blue"
      },
      {
        title: "Dashboard Layout",
        description: "Main application layout with navigation and user context",
        path: "/",
        icon: LayoutDashboard,
        color: "green"
      }
    ]
  },
  {
    title: "Admin Panel Components",
    description: "Comprehensive admin tools for team management",
    items: [
      {
        title: "Admin Panel",
        description: "Main admin dashboard with role-based access control",
        path: "/admin",
        icon: Shield,
        color: "red"
      },
      {
        title: "User Creation",
        description: "Create new team member accounts with secure credentials",
        path: "/user-creation",
        icon: UserPlus,
        color: "purple"
      },
      {
        title: "Team Management",
        description: "Create, edit, and manage organizational teams",
        path: "/team-management",
        icon: Settings,
        color: "orange"
      },
      {
        title: "Team Members List",
        description: "View and manage team members with filtering",
        path: "/team-members",
        icon: Users,
        color: "teal"
      }
    ]
  },
  {
    title: "Team Progress & Analytics",
    description: "Monitor team performance and progress",
    items: [
      {
        title: "Team Progress View",
        description: "Real-time team member progress with visual indicators",
        path: "/team-progress",
        icon: TrendingUp,
        color: "pink"
      }
    ]
  }
];

export default function ComponentShowcase() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 p-6">
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="mx-auto w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center mb-6">
            <Shield className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            Team Management System
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            A comprehensive team management and time tracking application with admin panel, 
            user creation, and team-based access control
          </p>
          <Badge variant="outline" className="mt-4 gap-2">
            <Eye className="h-4 w-4" />
            Component Showcase
          </Badge>
        </div>

        {/* Component Categories */}
        <div className="space-y-12">
          {componentCategories.map((category, idx) => (
            <div key={idx} className="space-y-6">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-foreground mb-2">
                  {category.title}
                </h2>
                <p className="text-muted-foreground">
                  {category.description}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {category.items.map((item, itemIdx) => (
                  <Card key={itemIdx} className="hover:shadow-lg transition-all duration-200 hover:scale-105 border-l-4 border-l-blue-500">
                    <CardHeader className="pb-4">
                      <div className="flex items-center gap-3 mb-2">
                        <div className={`p-2 bg-${item.color}-100 dark:bg-${item.color}-900/20 rounded-lg`}>
                          <item.icon className={`h-5 w-5 text-${item.color}-600 dark:text-${item.color}-400`} />
                        </div>
                        <CardTitle className="text-lg">{item.title}</CardTitle>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    </CardHeader>
                    <CardContent>
                      <Link href={item.path}>
                        <Button className="w-full" variant="outline" data-testid={`nav-${item.path.replace('/', '')}`}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Component
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Features Overview */}
        <div className="mt-16 p-8 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm rounded-xl border">
          <h3 className="text-xl font-semibold mb-4 text-center">Key Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-blue-600" />
              <span>Role-based Access Control</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-green-600" />
              <span>Team-based Visibility</span>
            </div>
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-purple-600" />
              <span>Secure User Creation</span>
            </div>
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-orange-600" />
              <span>Team Management</span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-pink-600" />
              <span>Progress Tracking</span>
            </div>
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-teal-600" />
              <span>Real-time Analytics</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 text-sm text-muted-foreground">
          <p>Built with React, TypeScript, Tailwind CSS, and Shadcn/ui components</p>
        </div>
      </div>
    </div>
  );
}