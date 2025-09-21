import { type TimeEntry, type Task, type Employee, type Todo } from "@shared/schema";
import { type IStorage } from '../../server/storage';

export interface ResolvedActivityContext {
  group: string;
  subgroup: string;
  activity: string;
  todoName?: string;
}

/**
 * Resolves activity grouping using the same sophisticated logic as KRA reports.
 * This ensures consistency between individual KRA reports and team pivot analysis.
 */
export class GroupingHelpers {
  
  /**
   * Gets task display name, prioritizing todo names when available
   * This matches the shared/utils/displayHelpers.ts logic exactly
   */
  private static async getTaskDisplayName(
    task: Task, 
    storage: IStorage, 
    todoCache: Map<string, Todo | null>
  ): Promise<string> {
    // Use todo name if task is linked to a todo, otherwise use task title
    if (task.todoId) {
      if (!todoCache.has(task.todoId)) {
        try {
          const todo = await storage.getTodo(task.todoId);
          todoCache.set(task.todoId, todo || null);
        } catch (error) {
          todoCache.set(task.todoId, null);
        }
      }
      const todo = todoCache.get(task.todoId);
      return todo?.name || task.title;
    }
    return task.title;
  }

  /**
   * Resolves activity context for a time entry using the EXACT same logic as KRA reports
   * This ensures team pivot analysis groups match individual KRA reports perfectly
   */
  public static async resolveTimeEntryContext(
    entry: TimeEntry,
    storage: IStorage,
    allTasks?: Task[],
    todoCache?: Map<string, Todo | null>
  ): Promise<ResolvedActivityContext> {
    
    // Initialize caches if not provided
    const tasks = allTasks || await storage.getAllTasks();
    const todoMap = todoCache || new Map<string, Todo | null>();
    
    // Find associated task for group info - EXACT same logic as UI and KRA reports
    let relatedTask = tasks.find(task => task.id === entry.taskId);
    
    // If no task found by taskId, try to match by description/title (just like UI)
    if (!relatedTask && entry.description) {
      // Need to check each task's display name
      for (const task of tasks) {
        const taskDisplayName = await this.getTaskDisplayName(task, storage, todoMap);
        if (taskDisplayName?.toLowerCase() === entry.description?.toLowerCase()) {
          relatedTask = task;
          break;
        }
      }
    }
    
    // Default values
    let group = 'Unassigned Time Entries';
    let subgroup = '—';
    let activity = entry.description || 'Time Entry';
    let todoName: string | undefined;
    
    // Apply sophisticated grouping logic from KRA reports
    if (relatedTask) {
      // Start with task's group info
      group = relatedTask.taskGroup || 'Unassigned Time Entries';
      subgroup = relatedTask.subGroup || '—';
      activity = relatedTask.title;
      
      // If task is linked to a todo, fetch the todo and prioritize todo's group
      // This is the KEY insight from KRA reports - todos override task groups!
      if (relatedTask.todoId) {
        if (!todoMap.has(relatedTask.todoId)) {
          try {
            const todo = await storage.getTodo(relatedTask.todoId);
            todoMap.set(relatedTask.todoId, todo || null);
          } catch (error) {
            console.warn('Failed to fetch todo for grouping:', relatedTask.todoId);
            todoMap.set(relatedTask.todoId, null);
          }
        }
        
        const todo = todoMap.get(relatedTask.todoId);
        if (todo) {
          // CRITICAL: Use todo's group instead of task's taskGroup
          // This is where "Monthly MIS Activities" and other proper group names come from!
          group = todo.group || group; // Prioritize todo.group over task.taskGroup
          subgroup = todo.subgroup || subgroup; // Also use todo's subgroup if available
          todoName = todo.name; // Store todo name for reference
          activity = todo.name; // Use todo name as activity for better clarity
        }
      }
    } else if (entry.todoId && !entry.taskId) {
      // If time entry is linked directly to a todo, fetch todo info
      if (!todoMap.has(entry.todoId)) {
        try {
          const todo = await storage.getTodo(entry.todoId);
          todoMap.set(entry.todoId, todo || null);
        } catch (error) {
          console.warn('Failed to fetch todo for time entry grouping:', entry.todoId);
          todoMap.set(entry.todoId, null);
        }
      }
      
      const todo = todoMap.get(entry.todoId);
      if (todo) {
        group = todo.group || 'Unassigned Time Entries'; // Use todo's group as group
        subgroup = todo.subgroup || 'General'; // Also use todo's subgroup
        activity = todo.name; // Use todo name as activity
        todoName = todo.name;
      }
    }
    
    return {
      group,
      subgroup,
      activity,
      todoName
    };
  }

  /**
   * Resolves activity context for multiple time entries efficiently using caching
   * This is optimized for team pivot analysis where we process many entries
   */
  public static async resolveMultipleTimeEntriesContext(
    entries: TimeEntry[],
    storage: IStorage
  ): Promise<Map<string, ResolvedActivityContext>> {
    
    // Pre-load all tasks and create shared caches for efficiency
    const allTasks = await storage.getAllTasks();
    const todoCache = new Map<string, Todo | null>();
    const resultMap = new Map<string, ResolvedActivityContext>();
    
    // Process each entry using shared caches
    for (const entry of entries) {
      const context = await this.resolveTimeEntryContext(entry, storage, allTasks, todoCache);
      resultMap.set(entry.id, context);
    }
    
    return resultMap;
  }

  /**
   * Groups time entries by resolved context for pivot analysis
   * Returns data structured for easy Excel export
   */
  public static async groupTimeEntriesForPivotAnalysis(
    timeEntries: TimeEntry[],
    employees: Employee[],
    storage: IStorage
  ): Promise<{
    groupedData: Map<string, Map<string, { employeeHours: Record<string, number>; totalHours: number }>>;
    contextMap: Map<string, ResolvedActivityContext>;
  }> {
    
    // Build employee lookup
    const employeeMap = new Map(employees.map(emp => [emp.id, emp]));
    
    // Resolve contexts for all entries
    const contextMap = await this.resolveMultipleTimeEntriesContext(timeEntries, storage);
    
    // Group data by resolved group and activity
    const groupedData = new Map<string, Map<string, { employeeHours: Record<string, number>; totalHours: number }>>();
    
    for (const entry of timeEntries) {
      const employee = employeeMap.get(entry.employeeId);
      if (!employee) continue;
      
      const context = contextMap.get(entry.id);
      if (!context) continue;
      
      const { group, activity } = context;
      
      // Ensure group exists in map
      if (!groupedData.has(group)) {
        groupedData.set(group, new Map());
      }
      
      const groupMap = groupedData.get(group)!;
      
      // Ensure activity exists in group
      if (!groupMap.has(activity)) {
        groupMap.set(activity, {
          employeeHours: {},
          totalHours: 0
        });
      }
      
      const activityData = groupMap.get(activity)!;
      
      // Add hours for this employee
      const employeeName = employee.name;
      activityData.employeeHours[employeeName] = (activityData.employeeHours[employeeName] || 0) + entry.hours;
      activityData.totalHours += entry.hours;
    }
    
    return { groupedData, contextMap };
  }
}