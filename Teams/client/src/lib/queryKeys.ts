/**
 * Centralized Query Keys Module
 * 
 * This module provides consistent cache key patterns across the entire application.
 * All components MUST use these keys to ensure proper cache invalidation and data consistency.
 * 
 * KEY PRINCIPLES:
 * 1. Use consistent hierarchical patterns: ['api', 'resource', 'scope', 'identifier']
 * 2. Employee-scoped data: ['api', 'resource', 'employee', employeeId]
 * 3. Department-scoped data: ['api', 'resource', 'department', departmentName]
 * 4. Date-scoped data: ['api', 'resource', 'date', dateString]
 * 5. Complex scopes: combine multiple identifiers in logical order
 */

export const queryKeys = {
  api: {
    // Employee management
    employees: {
      all: ['api', 'employees'] as const,
      detail: (id: string) => ['api', 'employees', id] as const,
      department: (department: string) => ['api', 'employees', 'department', department] as const,
    },

    // Task management
    tasks: {
      all: ['api', 'tasks'] as const,
      employee: (employeeId: string) => ['api', 'tasks', 'employee', employeeId] as const,
      detail: (taskId: string) => ['api', 'tasks', taskId] as const,
      department: (department: string) => ['api', 'tasks', 'department', department] as const,
    },

    // Time entries
    timeEntries: {
      all: ['api', 'time-entries'] as const,
      employee: (employeeId: string) => ['api', 'time-entries', 'employee', employeeId] as const,
      employeeDate: (employeeId: string, date: string) => ['api', 'time-entries', 'employee', employeeId, 'date', date] as const,
      employeeToday: (employeeId: string) => ['api', 'time-entries', 'employee', employeeId, 'today'] as const,
      department: (department: string) => ['api', 'time-entries', 'department', department] as const,
      departmentDate: (department: string, date: string) => ['api', 'time-entries', 'department', department, 'date', date] as const,
      detail: (entryId: string) => ['api', 'time-entries', entryId] as const,
    },

    // Admin management
    admin: {
      users: {
        all: ['api', 'admin', 'users'] as const,
        detail: (userId: string) => ['api', 'admin', 'users', userId] as const,
        department: (department: string) => ['api', 'admin', 'users', 'department', department] as const,
      },
      todos: {
        all: ['api', 'admin', 'todos'] as const,
        detail: (todoId: string) => ['api', 'admin', 'todos', todoId] as const,
        department: (department: string) => ['api', 'admin', 'todos', 'department', department] as const,
      },
      departments: {
        all: ['api', 'departments'] as const,
        detail: (departmentId: string) => ['api', 'departments', departmentId] as const,
      },
      teams: {
        all: ['api', 'admin', 'teams'] as const,
        detail: (teamId: string) => ['api', 'admin', 'teams', teamId] as const,
      },
    },

    // User favorites
    favorites: {
      all: ['api', 'favorites'] as const,
      employee: (employeeId: string) => ['api', 'favorites', 'employee', employeeId] as const,
    },

    // Reports and metrics
    reports: {
      all: ['api', 'reports'] as const,
      metrics: ['api', 'reports', 'metrics'] as const,
      employeeMetrics: (employeeId: string) => ['api', 'reports', 'employee', employeeId] as const,
      departmentMetrics: (department: string) => ['api', 'reports', 'department', department] as const,
      dateRange: (startDate: string, endDate: string) => ['api', 'reports', 'range', startDate, endDate] as const,
    },

    // Telegram integration
    telegram: {
      status: ['api', 'telegram', 'status'] as const,
      employee: (employeeId: string) => ['api', 'telegram', 'employee', employeeId] as const,
    },

    // Public todos (employee-accessible)
    todos: {
      all: ['api', 'todos'] as const,
      detail: (todoId: string) => ['api', 'todos', todoId] as const,
    },

    // Department data
    department: {
      employees: (department: string) => ['api', 'department', department, 'employees'] as const,
      timeEntries: (department: string) => ['api', 'department', department, 'time-entries'] as const,
      tasks: (department: string) => ['api', 'department', department, 'tasks'] as const,
    },
  }
} as const;

/**
 * Cache Invalidation Helpers
 * 
 * These functions handle cascade invalidation when core data changes.
 * Use these in mutations to ensure all affected caches are invalidated.
 */
export const invalidationHelpers = {
  /**
   * Invalidate all todo-related caches after admin todo changes
   * CRITICAL: This fixes the retrospective effects cache invalidation bug
   */
  invalidateAfterTodoChange: (queryClient: any) => {
    // Direct admin todo caches
    queryClient.invalidateQueries({ queryKey: queryKeys.api.admin.todos.all });
    
    // CRITICAL FIX: Employee-facing todo caches - this was missing!
    queryClient.invalidateQueries({ queryKey: queryKeys.api.todos.all });
    
    // CRITICAL: Cascade to tasks since TaskWithTodo depends on todo data
    queryClient.invalidateQueries({ queryKey: queryKeys.api.tasks.all });
    
    // CRITICAL: Cascade to time entries since TimeEntryWithTaskTodo depends on todo data
    queryClient.invalidateQueries({ queryKey: queryKeys.api.timeEntries.all });
    
    // Reports also depend on task/todo metadata
    queryClient.invalidateQueries({ queryKey: queryKeys.api.reports.all });
    
    // Department-specific caches that might include task/todo data
    queryClient.invalidateQueries({ queryKey: ['api', 'department'] });
  },

  /**
   * Invalidate all task-related caches after task changes
   */
  invalidateAfterTaskChange: (queryClient: any) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.api.tasks.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.timeEntries.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.reports.all });
  },

  /**
   * Invalidate all time entry-related caches after time entry changes
   */
  invalidateAfterTimeEntryChange: (queryClient: any) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.api.timeEntries.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.reports.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.tasks.all }); // Task completion status may change
  },

  /**
   * Invalidate all employee-related caches after employee changes
   */
  invalidateAfterEmployeeChange: (queryClient: any) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.api.employees.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.admin.users.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.tasks.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.timeEntries.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.reports.all });
    queryClient.invalidateQueries({ queryKey: ['api', 'department'] });
  },

  /**
   * Invalidate all department-related caches after department changes
   */
  invalidateAfterDepartmentChange: (queryClient: any) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.api.admin.departments.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.employees.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.admin.users.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.api.admin.todos.all });
    queryClient.invalidateQueries({ queryKey: ['api', 'department'] });
  },
};

/**
 * Type-safe query key factory functions
 */
export type QueryKeys = typeof queryKeys;
export type ApiQueryKeys = typeof queryKeys.api;

export default queryKeys;