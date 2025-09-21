import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { getTaskDisplayName } from "@shared/utils/displayHelpers";

interface ActivityItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  employee?: {
    name: string;
    department: string;
  };
}

export default function RecentActivity() {
  const { data: activities, isLoading } = useQuery<ActivityItem[]>({
    queryKey: ['api', 'recent-activity'],
  });

  if (isLoading) {
    return (
      <Card className="lg:col-span-2 bg-surface shadow-sm border border-border">
        <CardHeader className="pb-4">
          <div className="animate-pulse">
            <div className="h-6 bg-muted rounded w-48 mb-2"></div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-start space-x-4 p-4 bg-accent/50 rounded-lg">
                <div className="w-10 h-10 bg-muted rounded-full animate-pulse"></div>
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded w-32 mb-2 animate-pulse"></div>
                  <div className="h-3 bg-muted rounded w-64 mb-2 animate-pulse"></div>
                  <div className="h-3 bg-muted rounded w-24 animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", className: string }> = {
      completed: { variant: "default", className: "bg-success text-white" },
      in_progress: { variant: "default", className: "bg-primary text-white" },
      pending: { variant: "default", className: "bg-warning text-white" },
    };
    
    const config = variants[status] || variants.pending;
    return (
      <Badge variant={config.variant} className={config.className}>
        {status.replace('_', ' ').toUpperCase()}
      </Badge>
    );
  };

  return (
    <Card className="lg:col-span-2 bg-surface shadow-sm border border-border" data-testid="recent-activity">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Recent Employee Activity</h2>
          <Select defaultValue="today">
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      
      <CardContent>
        {!activities || activities.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No recent activity to display</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => (
              <div 
                key={activity.id} 
                className="flex items-start space-x-4 p-4 bg-accent/50 rounded-lg"
                data-testid={`activity-${activity.id}`}
              >
                <Avatar className="w-10 h-10">
                  <AvatarFallback>
                    {activity.employee?.name?.split(' ').map(n => n[0]).join('') || 'U'}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-foreground">
                      {activity.employee?.name || 'Unknown Employee'}
                    </h4>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  
                  <p className="text-sm text-muted-foreground mt-1">
                    Task: "{getTaskDisplayName(activity)}"
                  </p>
                  
                  <div className="flex items-center mt-2 space-x-2">
                    {getStatusBadge(activity.status)}
                    {activity.employee?.department && (
                      <span className="text-xs text-muted-foreground">
                        {activity.employee.department}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
