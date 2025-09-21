import { type TimeEntry, type Task, type Employee, type Todo } from "@shared/schema";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isWeekend, differenceInDays } from 'date-fns';
import { type IStorage } from '../../storage';

export interface KRAMetrics {
  totalHours: number;
  totalActivities: number;
  groupsInvolved: number;
  daysWorked: number;
  averageHoursPerDay: number;
  workingDaysInMonth: number;
  attendancePercentage: number;
  uniqueGroups: string[];
  groupBreakdown: GroupBreakdown[];
  activityBreakdown: ActivityBreakdown[];
  detailedBreakdown: DetailedBreakdown[];
  performanceIndicators: PerformanceIndicator[];
}

export interface GroupBreakdown {
  group: string;
  hours: number;
  activities: number;
  percentage: number;
}

export interface PerformanceIndicator {
  label: string;
  value: string;
  color: string;
  bgColor: string;
}

export interface ActivityBreakdown {
  todoName?: string; // Todo name if linked to a todo
  activity: string;
  group: string;
  subgroup?: string;
  hours: number;
  percentage: number;
  source: 'timeEntry' | 'task';
  date?: string;
}

export interface DetailedBreakdown {
  date: string;
  group: string;
  subgroup: string;
  activity: string;
  hours: number;
  employee: string;
  source: 'timeEntry' | 'task';
}

export class KRAMetricsCalculator {
  static async calculateMonthlyMetrics(
    timeEntries: TimeEntry[], 
    tasks: Task[], 
    employee: Employee,
    year: number, 
    month: number,
    storage: IStorage
  ): Promise<KRAMetrics> {
    const monthStart = startOfMonth(new Date(year, month - 1));
    const monthEnd = endOfMonth(new Date(year, month - 1));
    
    // Filter data for the specific month
    const monthlyTimeEntries = timeEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate >= monthStart && entryDate <= monthEnd;
    });
    
    const monthlyTasks = tasks.filter(task => {
      const taskDate = task.createdAt ? new Date(task.createdAt) : null;
      return taskDate && taskDate >= monthStart && taskDate <= monthEnd;
    });
    
    // Calculate basic metrics
    const totalHours = monthlyTimeEntries.reduce((sum, entry) => sum + entry.hours, 0);
    
    // Calculate activity breakdown first to get accurate activity count
    const activityBreakdown = await this.calculateActivityBreakdown(
      monthlyTimeEntries,
      totalHours,
      employee,
      storage
    );
    
    const totalActivities = activityBreakdown.length;
    
    // Calculate unique groups from activity breakdown (which now has correct todo group prioritization)
    // This ensures group breakdown matches activity breakdown exactly
    const uniqueGroups = Array.from(new Set(activityBreakdown.map(activity => activity.group)));
    const groupsInvolved = uniqueGroups.length;
    
    // Calculate working days
    const allDaysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const workingDaysInMonth = allDaysInMonth.filter(day => !isWeekend(day)).length;
    
    // Calculate days actually worked
    const workedDates = new Set(
      monthlyTimeEntries.map(entry => format(new Date(entry.date), 'yyyy-MM-dd'))
    );
    const daysWorked = workedDates.size;
    
    // Calculate averages and percentages
    const averageHoursPerDay = daysWorked > 0 ? totalHours / daysWorked : 0;
    const attendancePercentage = workingDaysInMonth > 0 ? (daysWorked / workingDaysInMonth) * 100 : 0;
    
    // Calculate group breakdown
    const groupBreakdown = this.calculateGroupBreakdown(
      monthlyTimeEntries, 
      monthlyTasks, 
      uniqueGroups, 
      totalHours,
      activityBreakdown
    );
    
    // Generate performance indicators
    const performanceIndicators = this.generatePerformanceIndicators(
      totalHours,
      groupsInvolved,
      attendancePercentage,
      averageHoursPerDay,
      workingDaysInMonth
    );
    
    // Calculate detailed breakdown using the SAME logic as activity breakdown
    // This ensures consistency with group and activity breakdowns
    const detailedBreakdown = await this.calculateDetailedBreakdownFromActivity(
      monthlyTimeEntries,
      activityBreakdown,
      employee,
      storage
    );
    
    return {
      totalHours: Math.round(totalHours * 100) / 100,
      totalActivities,
      groupsInvolved,
      daysWorked,
      averageHoursPerDay: Math.round(averageHoursPerDay * 100) / 100,
      workingDaysInMonth,
      attendancePercentage: Math.round(attendancePercentage * 100) / 100,
      uniqueGroups,
      groupBreakdown,
      activityBreakdown,
      detailedBreakdown,
      performanceIndicators
    };
  }
  
  private static calculateGroupBreakdown(
    timeEntries: TimeEntry[], 
    tasks: Task[], 
    uniqueGroups: string[], 
    totalHours: number,
    activityBreakdown: ActivityBreakdown[]
  ): GroupBreakdown[] {
    const groupBreakdowns = uniqueGroups.map(group => {
      // Calculate hours and activities for this group from activity breakdown
      // This ensures consistency with the activity breakdown data
      const groupActivities = activityBreakdown.filter(activity => activity.group === group);
      const groupHours = groupActivities.reduce((sum, activity) => sum + activity.hours, 0);
      
      // Calculate percentage
      const percentage = totalHours > 0 ? (groupHours / totalHours) * 100 : 0;
      
      return {
        group,
        hours: Math.round(groupHours * 100) / 100,
        activities: groupActivities.length,
        percentage: Math.round(percentage * 100) / 100
      };
    });
    
    // Filter out groups with no time entries (hours = 0) as requested by user
    return groupBreakdowns
      .filter(breakdown => breakdown.hours > 0)
      .sort((a, b) => b.hours - a.hours); // Sort by hours descending
  }
  
  private static generatePerformanceIndicators(
    totalHours: number,
    groupsInvolved: number,
    attendancePercentage: number,
    averageHoursPerDay: number,
    workingDaysInMonth: number
  ): PerformanceIndicator[] {
    const indicators: PerformanceIndicator[] = [];
    
    // Performance level based on total hours
    if (totalHours >= 160) {
      indicators.push({
        label: "High Performance",
        value: `${totalHours}h total`,
        color: "#FFFFFF",
        bgColor: "#2E7D32"
      });
    } else if (totalHours >= 120) {
      indicators.push({
        label: "Good Performance", 
        value: `${totalHours}h total`,
        color: "#FFFFFF",
        bgColor: "#1976D2"
      });
    } else if (totalHours >= 80) {
      indicators.push({
        label: "Average Performance",
        value: `${totalHours}h total`, 
        color: "#FFFFFF",
        bgColor: "#F57C00"
      });
    }
    
    // Variety assessment based on groups
    if (groupsInvolved >= 5) {
      indicators.push({
        label: "Excellent Variety",
        value: `${groupsInvolved} groups`,
        color: "#FFFFFF", 
        bgColor: "#7B1FA2"
      });
    } else if (groupsInvolved >= 3) {
      indicators.push({
        label: "Good Variety",
        value: `${groupsInvolved} groups`,
        color: "#FFFFFF",
        bgColor: "#303F9F"
      });
    }
    
    // Domain expertise
    if (groupsInvolved >= 4) {
      indicators.push({
        label: "Multi-Domain Expert",
        value: `${groupsInvolved} domains`,
        color: "#FFFFFF",
        bgColor: "#00796B"
      });
    }
    
    // Attendance assessment
    if (attendancePercentage >= 90) {
      indicators.push({
        label: "Excellent Attendance",
        value: `${attendancePercentage.toFixed(1)}%`,
        color: "#FFFFFF",
        bgColor: "#388E3C"
      });
    } else if (attendancePercentage >= 75) {
      indicators.push({
        label: "Good Attendance", 
        value: `${attendancePercentage.toFixed(1)}%`,
        color: "#FFFFFF",
        bgColor: "#1976D2"
      });
    }
    
    // Productivity assessment
    if (averageHoursPerDay >= 8) {
      indicators.push({
        label: "High Productivity",
        value: `${averageHoursPerDay.toFixed(1)}h/day`,
        color: "#FFFFFF",
        bgColor: "#D32F2F"
      });
    } else if (averageHoursPerDay >= 6) {
      indicators.push({
        label: "Good Productivity",
        value: `${averageHoursPerDay.toFixed(1)}h/day`, 
        color: "#FFFFFF",
        bgColor: "#1976D2"
      });
    }
    
    return indicators;
  }

  private static async calculateActivityBreakdown(
    timeEntries: TimeEntry[], 
    totalHours: number,
    employee: Employee,
    storage: IStorage
  ): Promise<ActivityBreakdown[]> {
    // Get all tasks for matching (just like UI does)
    const allTasks = await storage.getAllTasks();
    
    // Cache for todos to match UI's getTaskDisplayName logic
    const todoCache = new Map<string, any>();
    
    // Helper to get task display name (matching UI logic exactly)
    const getTaskDisplayName = async (task: Task): Promise<string> => {
      // Use todo name if task is linked to a todo, otherwise use task title
      // This matches the shared/utils/displayHelpers.ts logic exactly
      if (task.todoId) {
        if (!todoCache.has(task.todoId)) {
          try {
            const todo = await storage.getTodo(task.todoId);
            todoCache.set(task.todoId, todo);
          } catch (error) {
            todoCache.set(task.todoId, null);
          }
        }
        const todo = todoCache.get(task.todoId);
        return todo?.name || task.title;
      }
      return task.title;
    };
    
    // EXACT same logic as UI's "Hours by Activity" section
    const getEntryContext = async (entry: TimeEntry): Promise<{group: string, subgroup: string, title: string}> => {
      // Find associated task for group info - EXACT same logic as UI
      let relatedTask = allTasks.find(task => task.id === entry.taskId);
      
      // If no task found by taskId, try to match by description/title (just like UI)
      if (!relatedTask && entry.description) {
        // Need to check each task's display name
        for (const task of allTasks) {
          const taskDisplayName = await getTaskDisplayName(task);
          if (taskDisplayName?.toLowerCase() === entry.description?.toLowerCase()) {
            relatedTask = task;
            break;
          }
        }
      }
      
      const group = relatedTask?.taskGroup || 'Unassigned Time Entries';
      const subgroup = relatedTask?.subGroup || '—';
      const title = entry.description || 'Time Entry';
      
      return { group, subgroup, title };
    };
    
    // Simple aggregation map: Group → Subgroup → Title → Hours
    const activityMap = new Map<string, {
      group: string;
      subgroup: string;
      title: string;
      hours: number;
      dates: Set<string>;
    }>();

    // Process each time entry and get EXACT context (just like UI)
    for (const entry of timeEntries) {
      const context = await getEntryContext(entry);
      
      // Create unique key for aggregation: Group|Subgroup|Title
      const key = `${context.group}|${context.subgroup}|${context.title}`;
      
      if (activityMap.has(key)) {
        const existing = activityMap.get(key)!;
        existing.hours += entry.hours;
        existing.dates.add(format(new Date(entry.date), 'yyyy-MM-dd'));
      } else {
        activityMap.set(key, {
          group: context.group,
          subgroup: context.subgroup,
          title: context.title,
          hours: entry.hours,
          dates: new Set([format(new Date(entry.date), 'yyyy-MM-dd')])
        });
      }
    }
    
    // Convert aggregated map to activity breakdown array
    const activities: ActivityBreakdown[] = [];
    
    for (const aggregated of Array.from(activityMap.values())) {
      const percentage = totalHours > 0 ? (aggregated.hours / totalHours) * 100 : 0;
      
      activities.push({
        todoName: aggregated.title, // Use title as todoName for compatibility
        activity: aggregated.title, // Use title as activity name
        group: aggregated.group,
        subgroup: aggregated.subgroup,
        hours: Math.round(aggregated.hours * 100) / 100,
        percentage: Math.round(percentage * 100) / 100,
        source: 'timeEntry', // Only time entries now
        date: Array.from(aggregated.dates).sort()[0] as string | undefined // Earliest date for this activity
      });
    }
    
    // Sort by hours descending
    return activities.sort((a, b) => b.hours - a.hours);
  }
  
  private static async calculateDetailedBreakdown(
    timeEntries: TimeEntry[], 
    employee: Employee,
    storage: IStorage
  ): Promise<DetailedBreakdown[]> {
    const details: DetailedBreakdown[] = [];
    
    // Cache for lookups
    const todoCache = new Map<string, Todo | null>();
    const taskCache = new Map<string, Task | null>();
    
    // Process time entries only (no fake task hours)
    for (const entry of timeEntries) {
      let group = 'Unassigned Time Entries';
      let subgroup = 'Time Tracking';
      let activity = entry.description || 'Time Entry';
      
      // Apply same consistent group/subgroup resolution logic
      if (entry.taskId) {
        if (!taskCache.has(entry.taskId)) {
          try {
            const task = await storage.getTask(entry.taskId);
            taskCache.set(entry.taskId, task || null);
          } catch (error) {
            console.warn('Failed to fetch task for detailed breakdown:', entry.taskId);
            taskCache.set(entry.taskId, null);
          }
        }
        
        const task = taskCache.get(entry.taskId);
        if (task) {
          group = task.taskGroup || 'Unassigned Time Entries';
          subgroup = task.subGroup || 'Tasks';
          activity = task.title; // Use task title as activity for consistency
        }
      }
      
      // If time entry is linked directly to a todo, fetch todo info
      if (entry.todoId && !entry.taskId) {
        if (!todoCache.has(entry.todoId)) {
          try {
            const todo = await storage.getTodo(entry.todoId);
            todoCache.set(entry.todoId, todo || null);
          } catch (error) {
            console.warn('Failed to fetch todo for detailed breakdown:', entry.todoId);
            todoCache.set(entry.todoId, null);
          }
        }
        
        const todo = todoCache.get(entry.todoId);
        if (todo) {
          group = todo.department || 'Unassigned Time Entries';
          activity = todo.name; // Use todo name as activity
        }
      }
      
      details.push({
        date: format(new Date(entry.date), 'MMM dd, yyyy'),
        group,
        subgroup,
        activity,
        hours: Math.round(entry.hours * 100) / 100,
        employee: employee.name,
        source: 'timeEntry' // Only time entries now
      });
    }
    
    // Sort by date ascending
    return details.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  private static async calculateDetailedBreakdownFromActivity(
    timeEntries: TimeEntry[], 
    activityBreakdown: ActivityBreakdown[],
    employee: Employee,
    storage: IStorage
  ): Promise<DetailedBreakdown[]> {
    const details: DetailedBreakdown[] = [];
    
    // Create a mapping from time entries to their corresponding activity breakdown
    // This ensures we use the EXACT SAME logic that makes group breakdown work perfectly
    const todoCache = new Map<string, Todo | null>();
    const taskCache = new Map<string, Task | null>();
    
    // Process each time entry using the same logic as activity breakdown
    for (const entry of timeEntries) {
      let group = 'Unassigned Time Entries';
      let subgroup = 'Time Tracking';
      let activity = entry.description || 'Time Entry';
      
      // Apply consistent group/subgroup resolution logic - IDENTICAL to calculateActivityBreakdown
      if (entry.taskId) {
        const task = taskCache.has(entry.taskId) ? taskCache.get(entry.taskId) : await (async () => {
          try {
            const t = await storage.getTask(entry.taskId!);
            taskCache.set(entry.taskId!, t || null);
            return t || null;
          } catch (error) {
            console.warn('Failed to fetch task:', entry.taskId);
            taskCache.set(entry.taskId!, null);
            return null;
          }
        })();
        
        if (task) {
          // Default to task's group info
          group = task.taskGroup || 'Unassigned Time Entries';
          subgroup = task.subGroup || 'Tasks';
          activity = task.title; // Use task title as activity for better clarity
          
          // If task is linked to a todo, fetch the todo and prioritize todo's group
          if (task.todoId) {
            const todo = todoCache.has(task.todoId) ? todoCache.get(task.todoId) : await (async () => {
              try {
                const t = await storage.getTodo(task.todoId!);
                todoCache.set(task.todoId!, t || null);
                return t || null;
              } catch (error) {
                console.warn('Failed to fetch todo for task:', task.todoId);
                todoCache.set(task.todoId!, null);
                return null;
              }
            })();
            
            if (todo) {
              // CRITICAL FIX: Use todo's group instead of task's taskGroup
              // This is where "Monthly MIS" and other group names come from!
              group = todo.group || group; // Prioritize todo.group over task.taskGroup
              subgroup = todo.subgroup || subgroup; // Also use todo's subgroup if available
            }
          }
        }
      } else if (entry.todoId && !entry.taskId) {
        // If time entry is linked directly to a todo, fetch todo info
        const todo = todoCache.has(entry.todoId) ? todoCache.get(entry.todoId) : await (async () => {
          try {
            const t = await storage.getTodo(entry.todoId!);
            todoCache.set(entry.todoId!, t || null);
            return t || null;
          } catch (error) {
            console.warn('Failed to fetch todo for time entry:', entry.todoId);
            todoCache.set(entry.todoId!, null);
            return null;
          }
        })();
        
        if (todo) {
          group = todo.group || 'Unassigned Time Entries'; // Use todo's group as group
          subgroup = todo.subgroup || 'General'; // Also use todo's subgroup
          activity = todo.name; // Use todo name as activity
        }
      } else {
        // FALLBACK: Use description directly (no normalization)
        group = 'General';
        subgroup = '—';
        activity = entry.description || 'Time Entry';
      }
      
      details.push({
        date: format(new Date(entry.date), 'MMM dd, yyyy'),
        group,
        subgroup,
        activity,
        hours: Math.round(entry.hours * 100) / 100,
        employee: employee.name,
        source: 'timeEntry' // Only time entries now
      });
    }
    
    // Sort by date ascending
    return details.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

}