import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, TrendingUp, Clock, Target, Eye, EyeOff, Filter } from 'lucide-react';
import { motion } from 'framer-motion';

interface TeamProgressViewProps {
  currentUser?: {
    id: string;
    fullName: string;
    role: string;
    teamId?: string;
  };
}

interface Employee {
  id: string;
  name: string;
  phone: string;
  department: string;
  isActive: boolean;
  createdAt: string;
}

interface TimeEntry {
  id: string;
  employeeId: string;
  taskTitle: string;
  hours: number;
  date: string;
  createdAt: string;
}


export default function TeamProgressView({ currentUser }: TeamProgressViewProps) {
  const [selectedTeamFilter, setSelectedTeamFilter] = useState<string>('all');
  const [showDetails, setShowDetails] = useState(true);

  const isAdmin = currentUser?.role === 'admin';

  // Real-time data queries (bypassing memory cache)
  const { data: departmentEmployees = [], refetch: refetchEmployees } = useQuery<Employee[]>({
    queryKey: ['api', 'department', 'employees'],
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 15000, // Refresh every 15 seconds for real-time updates
    staleTime: 0, // Always consider data stale for fresh updates
  });

  const { data: departmentTimeEntries = [], refetch: refetchTimeEntries } = useQuery<TimeEntry[]>({
    queryKey: ['api', 'department', 'time-entries'],
    refetchOnMount: 'always',
    refetchOnWindowFocus: true, 
    refetchInterval: 15000, // Refresh every 15 seconds for real-time updates
    staleTime: 0, // Always consider data stale for fresh updates
  });

  // Process real employee data with time aggregation
  const getVisibleMembers = () => {
    if (!departmentEmployees || !departmentTimeEntries) return [];

    const today = new Date().toISOString().split('T')[0];
    const thisMonth = new Date().toISOString().substring(0, 7); // YYYY-MM format

    return departmentEmployees.map(employee => {
      // Aggregate time entries by employee ID (not name to avoid mismatches)
      const employeeTimeEntries = departmentTimeEntries.filter(entry => entry.employeeId === employee.id);
      
      // Calculate today's hours
      const todayHours = employeeTimeEntries
        .filter(entry => entry.date === today)
        .reduce((sum, entry) => sum + entry.hours, 0);
      
      // Calculate monthly hours
      const monthlyHours = employeeTimeEntries
        .filter(entry => entry.date.startsWith(thisMonth))
        .reduce((sum, entry) => sum + entry.hours, 0);
      
      // Determine activity status based on latest time entry
      const latestEntry = employeeTimeEntries
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      
      const lastActivity = latestEntry ? new Date(latestEntry.createdAt) : new Date(employee.createdAt);
      
      return {
        id: employee.id,
        name: employee.name,
        department: employee.department,
        todayHours,
        monthlyHours,
        completedTasks: 0, // TODO: Implement task counting when tasks are linked to employees
        totalTasks: 0,
        lastActivity,
        designation: employee.department + ' Team Member',
        isActive: employee.isActive
      };
    });
  };

  const getTeamInfo = (department: string) => {
    // Map department names to team-like info
    const departmentColors: { [key: string]: string } = {
      'Kgen': 'blue',
      'Sales': 'green', 
      'Marketing': 'purple',
      'HR': 'orange',
      'IT': 'cyan',
      'Finance': 'pink'
    };
    
    return {
      id: department,
      name: department + ' Department',
      color: departmentColors[department] || 'gray'
    };
  };

  const getActivityStatus = (lastActivity: Date) => {
    const now = new Date();
    const diffHours = (now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60);

    if (diffHours < 1) {
      return { status: 'active', text: 'Active now', color: 'bg-green-500' };
    } else if (diffHours < 24) {
      return { status: 'recent', text: `${Math.floor(diffHours)}h ago`, color: 'bg-yellow-500' };
    } else {
      const diffDays = Math.floor(diffHours / 24);
      return { status: 'inactive', text: `${diffDays}d ago`, color: 'bg-gray-500' };
    }
  };

  const visibleMembers = getVisibleMembers();

  return (
    <Card className="bg-white dark:bg-gray-800">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Team Progress Overview
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {isAdmin ? 'Monitor progress across all teams' : 'Track your team\'s progress and activity'}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                refetchEmployees();
                refetchTimeEntries();
              }}
              className="gap-2"
              data-testid="button-refresh-team-progress"
            >
              <TrendingUp className="h-4 w-4" />
              Refresh Data
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setShowDetails(!showDetails)}
              className="gap-2"
              data-testid="toggle-progress-details"
            >
              {showDetails ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showDetails ? 'Hide Details' : 'Show Details'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {visibleMembers.length === 0 ? (
          <div className="text-center py-8">
            <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-muted-foreground">No team members found</p>
            <p className="text-sm text-muted-foreground mt-1">Check your team assignment or filters</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleMembers.map((member) => {
              const team = getTeamInfo(member.department);
              const taskCompletionRate = member.totalTasks > 0 ? Math.round((member.completedTasks / member.totalTasks) * 100) : 0;
              const monthlyGoalProgress = Math.min(100, Math.round((member.monthlyHours / 184) * 100));
              const activity = getActivityStatus(member.lastActivity);

              return (
                <motion.div
                  key={member.id}
                  whileHover={{ scale: 1.02, y: -2 }}
                  data-testid={`progress-card-${member.id}`}
                >
                  <Card className="h-full border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all duration-200">
                    <CardContent className="p-4">
                      {/* Header */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="relative">
                          <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                          <div className={`absolute -top-1 -right-1 w-4 h-4 ${activity.color} rounded-full border-2 border-white dark:border-gray-800`}></div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 dark:text-white truncate" data-testid={`progress-name-${member.id}`}>
                            {member.name}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            {member.department && (
                              <Badge variant="outline" className="gap-1 text-xs">
                                <div className={`w-2 h-2 rounded-full bg-blue-500`}></div>
                                {member.department} Department
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      {showDetails && (
                        <div className="space-y-4">
                          {/* Activity Status */}
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-600 dark:text-gray-300">Status:</span>
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                              activity.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                              activity.status === 'recent' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                              'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                            }`} data-testid={`progress-status-${member.id}`}>
                              {activity.text}
                            </span>
                          </div>

                          {/* Today's Hours */}
                          <div className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                              <Clock className="h-4 w-4" />
                              Today:
                            </span>
                            <span className="font-semibold text-blue-600 dark:text-blue-400" data-testid={`progress-today-${member.id}`}>
                              {member.todayHours.toFixed(1)}h
                            </span>
                          </div>

                          {/* Monthly Hours */}
                          <div className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                              <TrendingUp className="h-4 w-4" />
                              This Month:
                            </span>
                            <span className="font-semibold text-purple-600 dark:text-purple-400" data-testid={`progress-monthly-${member.id}`}>
                              {member.monthlyHours.toFixed(1)}h
                            </span>
                          </div>

                          {/* Task Progress */}
                          <div>
                            <div className="flex items-center justify-between text-sm mb-2">
                              <span className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                                <Target className="h-4 w-4" />
                                Tasks:
                              </span>
                              <span className="text-sm text-gray-500 dark:text-gray-400" data-testid={`progress-tasks-${member.id}`}>
                                {member.completedTasks}/{member.totalTasks} ({taskCompletionRate}%)
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                              <motion.div
                                className="h-2 rounded-full bg-gradient-to-r from-green-400 to-blue-500"
                                initial={{ width: 0 }}
                                animate={{ width: `${taskCompletionRate}%` }}
                                transition={{ duration: 1, delay: 0.2 }}
                              />
                            </div>
                          </div>

                          {/* Monthly Goal Progress */}
                          <div>
                            <div className="flex items-center justify-between text-sm mb-2">
                              <span className="text-gray-600 dark:text-gray-300">Monthly Goal:</span>
                              <span className="text-sm text-gray-500 dark:text-gray-400">
                                {monthlyGoalProgress}%
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                              <motion.div
                                className="h-2 rounded-full bg-gradient-to-r from-purple-400 to-pink-500"
                                initial={{ width: 0 }}
                                animate={{ width: `${monthlyGoalProgress}%` }}
                                transition={{ duration: 1, delay: 0.4 }}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}