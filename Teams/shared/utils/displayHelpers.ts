import type { TaskWithTodo } from '../schema';

/**
 * Centralized Display Helper Functions
 * 
 * These functions ensure consistent retrospective effects across the entire application.
 * They prioritize todo data over task data for display purposes, ensuring that when
 * admins change todo names/details, these changes automatically appear everywhere
 * in the application.
 * 
 * The precedence pattern is always: todo.field || task.field || fallback
 */

/**
 * Gets the display name for a task, prioritizing todo name over task title.
 * Guarantees that admin todo name changes instantly reflect in ALL task displays.
 * 
 * @param task - TaskWithTodo object (task with optional todo information)
 * @returns The display name (todo name if available, otherwise task title)
 */
export function getTaskDisplayName(task: TaskWithTodo): string {
  return task.todo?.name || task.title;
}

/**
 * Gets the display description for a task, prioritizing todo description over task description.
 * Ensures retrospective effects work for historical data.
 * 
 * @param task - TaskWithTodo object (task with optional todo information)
 * @returns The display description (todo description if available, otherwise task description, or empty string)
 */
export function getTaskDisplayDescription(task: TaskWithTodo): string {
  return task.todo?.description || task.description || "";
}

/**
 * Gets the estimated hours for a task, prioritizing todo estimated hours over task estimated hours.
 * Provides consistent time estimates across all components.
 * 
 * @param task - TaskWithTodo object (task with optional todo information)
 * @returns The estimated hours (todo estimated hours if available, otherwise task estimated hours, or 0)
 */
export function getTaskEstimatedHours(task: TaskWithTodo): number {
  return task.todo?.estimatedHours ?? task.estimatedHours ?? 0;
}

/**
 * Gets complete display information for a task, combining all display fields.
 * This is the primary function for components that need comprehensive task display data.
 * 
 * @param task - TaskWithTodo object (task with optional todo information)
 * @returns Complete display object with name, description, and estimatedHours
 */
export function getTaskDisplayInfo(task: TaskWithTodo) {
  return {
    name: getTaskDisplayName(task),
    description: getTaskDisplayDescription(task),
    estimatedHours: getTaskEstimatedHours(task),
    // Include original task data for reference
    taskId: task.id,
    todoId: task.todoId,
    status: task.status,
    priority: task.priority,
    taskGroup: task.taskGroup,
    subGroup: task.subGroup,
    subSubGroup: task.subSubGroup,
    dueDate: task.dueDate,
    actualHours: task.actualHours,
    createdAt: task.createdAt,
    completedAt: task.completedAt
  };
}

/**
 * Type for the complete display information object returned by getTaskDisplayInfo
 */
export type TaskDisplayInfo = ReturnType<typeof getTaskDisplayInfo>;

/**
 * Utility function to check if a task has associated todo information.
 * Useful for components that need to show different UI based on todo availability.
 * 
 * @param task - TaskWithTodo object
 * @returns Boolean indicating whether the task has todo information
 */
export function hasTaskTodoInfo(task: TaskWithTodo): boolean {
  return task.todo !== null && task.todo !== undefined;
}

/**
 * Gets the department from todo or task information.
 * For tasks with todos, uses todo department. For standalone tasks, uses the general department logic.
 * 
 * @param task - TaskWithTodo object
 * @returns Department string (from todo if available, otherwise task group)
 */
export function getTaskDisplayDepartment(task: TaskWithTodo): string {
  return task.todo?.department || task.taskGroup || "General";
}

/**
 * Utility function to get display priority with better readability.
 * 
 * @param task - TaskWithTodo object
 * @returns Formatted priority string
 */
export function getTaskDisplayPriority(task: TaskWithTodo): string {
  const priority = task.priority;
  switch (priority) {
    case 'low':
      return 'Low Priority';
    case 'medium':
      return 'Medium Priority';
    case 'high':
      return 'High Priority';
    case 'urgent':
      return 'Urgent';
    default:
      return 'Medium Priority';
  }
}

/**
 * Utility function to get display status with better readability.
 * 
 * @param task - TaskWithTodo object
 * @returns Formatted status string
 */
export function getTaskDisplayStatus(task: TaskWithTodo): string {
  const status = task.status;
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'in_progress':
      return 'In Progress';
    case 'completed':
      return 'Completed';
    default:
      return 'Pending';
  }
}

/**
 * Gets a comprehensive summary for task cards and lists.
 * Combines all essential display information into a single object.
 * 
 * @param task - TaskWithTodo object
 * @returns Comprehensive summary object for UI display
 */
export function getTaskDisplaySummary(task: TaskWithTodo) {
  const est = getTaskEstimatedHours(task);
  const act = task.actualHours ?? 0;
  const pct = est > 0 ? Math.min(100, Math.round((act / est) * 100)) : 0;
  
  return {
    ...getTaskDisplayInfo(task),
    department: getTaskDisplayDepartment(task),
    displayPriority: getTaskDisplayPriority(task),
    displayStatus: getTaskDisplayStatus(task),
    hasTodo: hasTaskTodoInfo(task),
    isOverdue: task.dueDate ? new Date(task.dueDate) < new Date() && task.status !== 'completed' : false,
    progressPercentage: pct
  };
}

/**
 * Type for the comprehensive summary object returned by getTaskDisplaySummary
 */
export type TaskDisplaySummary = ReturnType<typeof getTaskDisplaySummary>;