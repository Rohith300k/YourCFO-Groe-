import { Card, CardContent } from "@/components/ui/card";
import { Users, CheckSquare, TrendingUp, Clock } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { MetricCardStory } from "@/components/ui/hover-storytelling";
import financialBgUrl from "@assets/generated_images/Financial_growth_analytics_background_8fc467e1.png";

interface MetricsData {
  activeEmployees: number;
  tasksToday: number;
  completionRate: number;
  avgHours: number;
}

export default function MetricsCards() {
  const { data: metrics, isLoading } = useQuery<MetricsData>({
    queryKey: ['api', 'reports', 'metrics'],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="p-6">
            <CardContent className="p-0">
              <div className="animate-pulse">
                <div className="h-4 bg-muted rounded w-24 mb-2"></div>
                <div className="h-8 bg-muted rounded w-16 mb-4"></div>
                <div className="h-3 bg-muted rounded w-20"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const metricsConfig = [
    {
      title: "Active Employees",
      value: metrics?.activeEmployees || 0,
      icon: Users,
      bgColor: "bg-blue-100 dark:bg-blue-900/20",
      iconColor: "text-primary",
      change: "+8%",
      changeType: "positive" as const,
    },
    {
      title: "Tasks Today",
      value: metrics?.tasksToday || 0,
      icon: CheckSquare,
      bgColor: "bg-green-100 dark:bg-green-900/20",
      iconColor: "text-success",
      change: "+12%",
      changeType: "positive" as const,
    },
    {
      title: "Completion Rate",
      value: `${metrics?.completionRate || 0}%`,
      icon: TrendingUp,
      bgColor: "bg-orange-100 dark:bg-orange-900/20",
      iconColor: "text-warning",
      change: "+3%",
      changeType: "positive" as const,
    },
    {
      title: "Avg Hours/Day",
      value: metrics?.avgHours || 0,
      icon: Clock,
      bgColor: "bg-purple-100 dark:bg-purple-900/20",
      iconColor: "text-purple-600",
      change: "-2%",
      changeType: "negative" as const,
    },
  ];

  return (
    <div 
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 relative p-6 rounded-lg" 
      data-testid="metrics-cards"
      style={{
        backgroundImage: `url(${financialBgUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Professional overlay for card readability */}
      <div className="absolute inset-0 bg-white/75 dark:bg-slate-900/75 backdrop-blur-sm rounded-lg"></div>
      <div className="relative z-10 contents">
      {metricsConfig.map((metric, index) => (
        <MetricCardStory
          key={index}
          title={metric.title}
          value={metric.value}
          change={metric.change}
          changeType={metric.changeType}
          insights={{
            trend: metric.changeType === 'positive' ? 'Team performance is trending upward' : 'Performance needs attention',
            prediction: 'Based on current trajectory, expect continued growth',
            comparison: 'Above industry average'
          }}
        >
          <Card className="bg-surface shadow-sm border border-border transition-all duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {metric.title}
                  </p>
                  <p 
                    className="text-3xl font-bold text-foreground mt-1"
                    data-testid={`metric-${metric.title.toLowerCase().replace(/[^a-z]/g, '-')}`}
                  >
                    {metric.value}
                  </p>
                </div>
                <div className={`w-12 h-12 ${metric.bgColor} rounded-lg flex items-center justify-center`}>
                  <metric.icon className={`${metric.iconColor} text-xl h-6 w-6`} />
                </div>
              </div>
              <div className="flex items-center mt-4">
                <span 
                  className={`text-sm font-medium ${
                    metric.changeType === 'positive' ? 'text-success' : 'text-error'
                  }`}
                >
                  {metric.change}
                </span>
                <span className="text-muted-foreground text-sm ml-2">from last week</span>
              </div>
            </CardContent>
          </Card>
        </MetricCardStory>
      ))}
      </div>
    </div>
  );
}
