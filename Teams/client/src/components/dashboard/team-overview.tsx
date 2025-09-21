import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQuery } from "@tanstack/react-query";
import teamBgUrl from "@assets/generated_images/Team_collaboration_section_background_6eb0feba.png";

interface Employee {
  id: string;
  name: string;
  department: string;
  isActive: boolean;
}

export default function TeamOverview() {
  const { data: employees, isLoading } = useQuery<Employee[]>({
    queryKey: ['api', 'employees'],
  });

  if (isLoading) {
    return (
      <Card className="bg-surface shadow-sm border border-border">
        <CardHeader>
          <div className="h-6 bg-muted rounded w-32 animate-pulse"></div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="h-4 bg-muted rounded w-24 animate-pulse"></div>
                <div className="h-4 bg-muted rounded w-8 animate-pulse"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const activeEmployees = employees?.filter(emp => emp.isActive) || [];
  const inactiveEmployees = employees?.filter(emp => !emp.isActive) || [];
  const totalEmployees = employees?.length || 0;

  const onlinePercentage = totalEmployees > 0 ? Math.round((activeEmployees.length / totalEmployees) * 100) : 0;
  const offlinePercentage = totalEmployees > 0 ? Math.round((inactiveEmployees.length / totalEmployees) * 100) : 0;

  // Mock top performers based on recent activity (would need actual metrics in real implementation)
  const topPerformers = activeEmployees.slice(0, 3);

  return (
    <Card 
      className="bg-surface shadow-sm border border-border relative overflow-hidden" 
      data-testid="team-overview"
      style={{
        backgroundImage: `url(${teamBgUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Professional overlay for content readability */}
      <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-lg"></div>
      <div className="relative z-10">
      <CardHeader>
        <h3 className="text-lg font-semibold text-foreground">Team Overview</h3>
      </CardHeader>
      
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-success rounded-full"></div>
              <span className="text-sm text-muted-foreground">
                Online ({activeEmployees.length})
              </span>
            </div>
            <span className="text-sm font-medium text-foreground">{onlinePercentage}%</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-warning rounded-full"></div>
              <span className="text-sm text-muted-foreground">
                Away (0)
              </span>
            </div>
            <span className="text-sm font-medium text-foreground">0%</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-muted rounded-full"></div>
              <span className="text-sm text-muted-foreground">
                Offline ({inactiveEmployees.length})
              </span>
            </div>
            <span className="text-sm font-medium text-foreground">{offlinePercentage}%</span>
          </div>
        </div>

        {topPerformers.length > 0 && (
          <>
            <div className="mt-6 pt-4 border-t border-border">
              <h4 className="text-sm font-medium text-foreground mb-3">Top Performers Today</h4>
              <div className="space-y-3">
                {topPerformers.map((employee, index) => (
                  <div 
                    key={employee.id} 
                    className="flex items-center justify-between"
                    data-testid={`top-performer-${index}`}
                  >
                    <div className="flex items-center space-x-2">
                      <Avatar className="w-6 h-6">
                        <AvatarFallback className="text-xs">
                          {employee.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-muted-foreground">
                        {employee.name.split(' ')[0]} {employee.name.split(' ')[1]?.[0]}.
                      </span>
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {Math.floor(Math.random() * 5) + 3} tasks
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
        </CardContent>
      </div>
    </Card>
  );
}
