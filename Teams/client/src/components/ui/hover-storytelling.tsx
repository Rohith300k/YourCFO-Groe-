import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, TrendingUp, Target, Star, Zap, Sparkles, CheckCircle, Timer, BarChart3 } from "lucide-react";
import { getTaskDisplayName } from "@shared/utils/displayHelpers";

interface HoverStoryProps {
  children: React.ReactNode;
  story: {
    title: string;
    description: string;
    metric?: string;
    trend?: "up" | "down" | "stable";
    color?: string;
    icon?: React.ReactNode;
    animation?: "pulse" | "glow" | "scale" | "float";
  };
  delay?: number;
  disabled?: boolean;
}

export function HoverStory({ children, story, delay = 300, disabled = false }: HoverStoryProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [showStory, setShowStory] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const handleMouseEnter = () => {
    if (disabled) return;
    setIsHovered(true);
    timeoutRef.current = setTimeout(() => {
      setShowStory(true);
    }, delay);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setShowStory(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  };

  const getAnimationVariants = () => {
    switch (story.animation) {
      case "pulse":
        return {
          hover: { scale: 1.02, boxShadow: "0 8px 30px rgba(0,0,0,0.12)" }
        };
      case "glow":
        return {
          hover: { 
            scale: 1.03, 
            boxShadow: `0 8px 30px ${story.color || 'rgba(59, 130, 246, 0.3)'}` 
          }
        };
      case "float":
        return {
          hover: { y: -4, scale: 1.02, boxShadow: "0 12px 40px rgba(0,0,0,0.15)" }
        };
      default:
        return {
          hover: { scale: 1.05, boxShadow: "0 10px 35px rgba(0,0,0,0.12)" }
        };
    }
  };

  return (
    <div className="relative">
      <motion.div
        variants={getAnimationVariants()}
        whileHover="hover"
        transition={{ duration: 0.2 }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="cursor-pointer"
      >
        {children}
      </motion.div>

      <AnimatePresence>
        {showStory && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 z-50"
          >
            <Card className="p-4 bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700 max-w-xs">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {story.icon && (
                    <div className={`p-1 rounded ${story.color || 'bg-blue-100 text-blue-600'}`}>
                      {story.icon}
                    </div>
                  )}
                  <h4 className="font-semibold text-sm">{story.title}</h4>
                </div>
                <p className="text-xs text-muted-foreground">{story.description}</p>
                {story.metric && (
                  <div className="flex items-center justify-between pt-1">
                    <Badge variant="secondary" className="text-xs">
                      {story.metric}
                    </Badge>
                    {story.trend && (
                      <div className={`flex items-center gap-1 text-xs ${
                        story.trend === 'up' ? 'text-green-600' : 
                        story.trend === 'down' ? 'text-red-600' : 'text-gray-500'
                      }`}>
                        <TrendingUp className={`h-3 w-3 ${
                          story.trend === 'down' ? 'rotate-180' : ''
                        }`} />
                        {story.trend}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface TimeEntryStoryProps {
  entry: {
    id: string;
    description: string;
    hours: number;
    date?: string;
    createdAt?: string;
  };
  children: React.ReactNode;
  dailyProgress?: number;
  isPersonalBest?: boolean;
}

export function TimeEntryStory({ entry, children, dailyProgress = 0, isPersonalBest = false }: TimeEntryStoryProps) {
  const getStoryData = () => {
    const hour = entry.createdAt ? new Date(entry.createdAt).getHours() : 12;
    
    if (isPersonalBest) {
      return {
        title: "High Productivity Session",
        description: `This ${entry.hours}h entry shows strong work focus. Consistent effort like this builds toward your goals.`,
        metric: `${entry.hours}h logged`,
        trend: "up" as const,
        color: "bg-blue-100 text-blue-600",
        icon: <CheckCircle className="h-4 w-4" />,
        animation: "pulse" as const
      };
    }
    
    if (hour < 9) {
      return {
        title: "Early Start",
        description: `Starting work at ${hour}:00 shows good time management. Early work sessions often have fewer interruptions.`,
        metric: `${entry.hours}h logged`,
        trend: "stable" as const,
        color: "bg-blue-100 text-blue-600",
        icon: <Clock className="h-4 w-4" />,
        animation: "pulse" as const
      };
    }
    
    if (hour > 18) {
      return {
        title: "Night Owl Power 🦉",
        description: `Working late shows commitment! This ${entry.hours}h session contributes to ${dailyProgress}% of your daily goal.`,
        metric: `${dailyProgress}% daily progress`,
        trend: "up" as const,
        color: "bg-purple-100 text-purple-600",
        icon: <Timer className="h-4 w-4" />,
        animation: "pulse" as const
      };
    }
    
    if (entry.hours >= 4) {
      return {
        title: "Focus Champion! 🎯",
        description: `A solid ${entry.hours}-hour work session! Deep work like this is the key to exceptional results.`,
        metric: `${entry.hours}h deep work`,
        trend: "up" as const,
        color: "bg-blue-100 text-blue-600",
        icon: <Target className="h-4 w-4" />,
        animation: "scale" as const
      };
    }
    
    return {
      title: "Steady Progress 📈",
      description: `Every ${entry.hours}h counts! Consistent effort like this builds toward your weekly goals.`,
      metric: `${dailyProgress}% of daily goal`,
      trend: "stable" as const,
      color: "bg-green-100 text-green-600",
      icon: <CheckCircle className="h-4 w-4" />,
      animation: "pulse" as const
    };
  };

  return <HoverStory story={getStoryData()}>{children}</HoverStory>;
}

interface MetricCardStoryProps {
  title: string;
  value: string | number;
  change: string;
  changeType: "positive" | "negative";
  children: React.ReactNode;
  insights?: {
    trend: string;
    prediction: string;
    comparison: string;
  };
}

export function MetricCardStory({ title, value, change, changeType, children, insights }: MetricCardStoryProps) {
  const getStoryData = () => {
    const stories = {
      "Active Employees": {
        title: "Team Engagement Story 👥",
        description: `${value} active team members are driving productivity forward. ${insights?.trend || 'Team engagement is strong'}.`,
        metric: `${change} change`,
        trend: changeType === "positive" ? "up" as const : "down" as const,
        color: "bg-blue-100 text-blue-600",
        icon: <Star className="h-4 w-4" />,
        animation: "glow" as const
      },
      "Tasks Today": {
        title: "Daily Momentum 🚀",
        description: `${value} tasks are in motion today! ${insights?.prediction || 'This pace suggests strong completion rates'}.`,
        metric: `${change} vs yesterday`,
        trend: changeType === "positive" ? "up" as const : "down" as const,
        color: "bg-green-100 text-green-600",
        icon: <Zap className="h-4 w-4" />,
        animation: "float" as const
      },
      "Completion Rate": {
        title: "Task Progress",
        description: `${value} completion rate indicates ${insights?.comparison || 'solid team performance'}. Work is progressing well.`,
        metric: `${change} change`,
        trend: changeType === "positive" ? "up" as const : "down" as const,
        color: "bg-purple-100 text-purple-600",
        icon: <BarChart3 className="h-4 w-4" />,
        animation: "pulse" as const
      },
      "Avg Hours/Day": {
        title: "Work-Life Balance 📊",
        description: `${value} average hours shows ${insights?.trend || 'healthy productivity levels'}. The team is maintaining sustainable pace.`,
        metric: `${change} vs target`,
        trend: changeType === "positive" ? "up" as const : "stable" as const,
        color: "bg-orange-100 text-orange-600",
        icon: <Sparkles className="h-4 w-4" />,
        animation: "scale" as const
      }
    };

    return stories[title as keyof typeof stories] || {
      title: "Performance Insight",
      description: `${value} represents current performance. ${change} indicates the direction we're heading.`,
      metric: change,
      trend: changeType === "positive" ? "up" as const : "down" as const,
      color: "bg-gray-100 text-gray-600",
      icon: <TrendingUp className="h-4 w-4" />,
      animation: "pulse" as const
    };
  };

  return <HoverStory story={getStoryData()} delay={200}>{children}</HoverStory>;
}


interface TaskStoryProps {
  task: {
    id: string;
    title: string;
    description?: string;
    taskGroup: string;
    subGroup?: string;
    status?: string;
    employeeId?: string;
    createdAt?: Date | null;
    estimatedHours?: number | null;
    todoId?: string | null;
    priority?: string | null;
    actualHours?: number | null;
    subSubGroup?: string | null;
    dueDate?: Date | null;
    completedAt?: Date | null;
    todo?: any; // Allow for optional todo relationship
  };
  children: React.ReactNode;
  timeSpent?: number;
  groupProgress?: number;
  isOverdue?: boolean;
}

export function TaskStory({ task, children, timeSpent = 0, groupProgress = 0, isOverdue = false }: TaskStoryProps) {
  const getStoryData = () => {
    if (isOverdue) {
      return {
        title: "Time Sensitive Task ⏰",
        description: `This ${task.taskGroup} task needs attention! You've spent ${timeSpent}h on it so far. Quick action could prevent delays.`,
        metric: `${timeSpent}h invested`,
        trend: "down" as const,
        color: "bg-red-100 text-red-600",
        icon: <Timer className="h-4 w-4" />,
        animation: "pulse" as const
      };
    }
    
    if (timeSpent >= 4) {
      return {
        title: "Deep Work Champion! 🎯",
        description: `You've invested ${timeSpent} hours in this ${task.taskGroup} task. Your focus on "${getTaskDisplayName(task)}" shows real commitment to quality work.`,
        metric: `${timeSpent}h deep focus`,
        trend: "up" as const,
        color: "bg-blue-100 text-blue-600",
        icon: <Target className="h-4 w-4" />,
        animation: "glow" as const
      };
    }
    
    if (task.status === 'completed') {
      return {
        title: "Task Completed! 🎉",
        description: `Great job finishing this ${task.taskGroup} task! You spent ${timeSpent}h bringing "${getTaskDisplayName(task)}" to completion.`,
        metric: "100% complete",
        trend: "up" as const,
        color: "bg-green-100 text-green-600",
        icon: <CheckCircle className="h-4 w-4" />,
        animation: "float" as const
      };
    }
    
    return {
      title: `${task.taskGroup} Progress 📈`,
      description: `This task in your ${task.taskGroup} group needs ${timeSpent > 0 ? `more attention. You've made a ${timeSpent}h start` : 'your attention to get started'}.`,
      metric: `${Math.round(groupProgress)}% group progress`,
      trend: "stable" as const,
      color: "bg-purple-100 text-purple-600",
      icon: <Sparkles className="h-4 w-4" />,
      animation: "scale" as const
    };
  };

  return <HoverStory story={getStoryData()} delay={250}>{children}</HoverStory>;
}