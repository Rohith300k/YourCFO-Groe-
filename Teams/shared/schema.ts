import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, jsonb, real, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Teams table - represents different organizational teams
export const teams = pgTable("teams", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  description: text("description"),
  color: text("color").default("blue"), // Team color for UI identification
  createdAt: timestamp("created_at").defaultNow(),
});

// Users table - application users with team assignment
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email"),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull().default("user"), // admin, user, team_lead
  teamId: varchar("team_id").references(() => teams.id),
  isActive: boolean("is_active").notNull().default(true),
  profilePhoto: text("profile_photo"), // Object storage path for photo
  designation: text("designation"), // Job title/role
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false), // Track tutorial completion
  createdAt: timestamp("created_at").defaultNow(),
  lastLoginAt: timestamp("last_login_at"),
});

// Departments table - represents organizational departments for todos and employee assignment
export const departments = pgTable("departments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  description: text("description"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Employee profiles - extends users with additional employee information
export const employees = pgTable("employees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  phoneNumber: text("phone_number").notNull().unique(),
  department: text("department").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  // Messaging fields
  telegramChatId: text("telegram_chat_id"),
  telegramUsername: text("telegram_username"),
  // Profile fields
  profilePhoto: text("profile_photo"), // Object storage path for photo
  mobileNumber: text("mobile_number"), // Personal mobile
  outlookEmail: text("outlook_email"), // Work email
  whatsappNumber: text("whatsapp_number"),
  designation: text("designation"), // Job title/role
  managerId: varchar("manager_id"), // Reports to manager - reference added separately to avoid circular dependency
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false), // Track tutorial completion
  createdAt: timestamp("created_at").defaultNow(),
});

// Todos table - department-wide todo items (not employee-specific)
export const todos = pgTable("todos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // Todo title
  department: text("department").notNull(), // User's login ID (auto-filled from user session)
  group: text("group").notNull(), // Todo group/category (user-defined)
  subgroup: text("subgroup"), // Subgroup within group
  description: text("description"),
  employeeId: varchar("employee_id").references(() => employees.id), // Optional - null for department-wide todos
  estimatedHours: integer("estimated_hours"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  todoId: varchar("todo_id").references(() => todos.id), // Optional reference to todos
  title: text("title").notNull(),
  description: text("description"),
  taskGroup: text("task_group").default("General"), // Main group/category
  subGroup: text("sub_group"), // Subgroup/subcategory
  subSubGroup: text("sub_sub_group"), // Additional subgroup if needed
  status: text("status").notNull().default("pending"), // pending, in_progress, completed
  estimatedHours: integer("estimated_hours"),
  actualHours: integer("actual_hours"),
  dueDate: timestamp("due_date"),
  priority: text("priority").notNull().default("medium"), // low, medium, high, urgent
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const timeEntries = pgTable("time_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  taskId: varchar("task_id").references(() => tasks.id),
  todoId: varchar("todo_id").references(() => todos.id), // Optional - for direct todo time logging
  date: timestamp("date").notNull(),
  hours: real("hours").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const dailyReports = pgTable("daily_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  date: timestamp("date").notNull(),
  totalHours: integer("total_hours").notNull(),
  tasksCompleted: integer("tasks_completed").notNull(),
  additionalActivities: text("additional_activities"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Favorites table - allows employees to mark tasks as favorites for quick access
export const favorites = pgTable("favorites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  taskId: varchar("task_id").references(() => tasks.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    // Unique constraint to prevent duplicate favorites for the same employee-task combination
    uniqueEmployeeTask: uniqueIndex("unique_employee_task").on(table.employeeId, table.taskId),
  }
});

// Hidden todos table - tracks which todos each user has hidden from their personal view
export const hiddenTodos = pgTable("hidden_todos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  todoId: varchar("todo_id").references(() => todos.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    // Unique constraint to prevent duplicate hidden entries for the same employee-todo combination
    uniqueEmployeeTodo: uniqueIndex("unique_employee_todo_hidden").on(table.employeeId, table.todoId),
  }
});

// Hidden tasks table - tracks which tasks each user has hidden from their personal view
export const hiddenTasks = pgTable("hidden_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  taskId: varchar("task_id").references(() => tasks.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    // Unique constraint to prevent duplicate hidden entries for the same employee-task combination
    uniqueEmployeeTask: uniqueIndex("unique_employee_task_hidden").on(table.employeeId, table.taskId),
  }
});

// Schemas for validation
export const insertTeamSchema = createInsertSchema(teams).omit({
  id: true,
  createdAt: true,
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  lastLoginAt: true,
});

export const insertEmployeeSchema = createInsertSchema(employees).omit({
  id: true,
  createdAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

// Base schema without refinements for partial updates
const baseTimeEntrySchema = createInsertSchema(timeEntries).omit({
  id: true,
  createdAt: true,
}).extend({
  date: z.string().or(z.date()).transform((val) => new Date(val)).optional().default(() => new Date()),
  hours: z.number().positive()
});

// Full schema with refinements for creation
export const insertTimeEntrySchema = baseTimeEntrySchema.refine((data) => {
  // Ensure either taskId OR todoId is provided, but not both
  const hasTaskId = !!data.taskId;
  const hasTodoId = !!data.todoId;
  return hasTaskId !== hasTodoId; // XOR: exactly one must be true
}, {
  message: "Time entry must have either taskId OR todoId, but not both",
  path: ["taskId"] // Path for error reporting
});

// Partial schema for updates (without strict refinements)
export const updateTimeEntrySchema = baseTimeEntrySchema.partial();

export const insertDailyReportSchema = createInsertSchema(dailyReports).omit({
  id: true,
  createdAt: true,
});

export const insertFavoriteSchema = createInsertSchema(favorites).omit({
  id: true,
  createdAt: true,
});

export const insertHiddenTodoSchema = createInsertSchema(hiddenTodos).omit({
  id: true,
  createdAt: true,
});

export const insertHiddenTaskSchema = createInsertSchema(hiddenTasks).omit({
  id: true,
  createdAt: true,
});

export const insertTodoSchema = createInsertSchema(todos).omit({
  id: true,
  createdAt: true,
  department: true, // Department is auto-filled from user session
});

export const insertDepartmentSchema = createInsertSchema(departments).omit({
  id: true,
  createdAt: true,
});

// Types
export type Team = typeof teams.$inferSelect;
export type InsertTeam = z.infer<typeof insertTeamSchema>;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Employee = typeof employees.$inferSelect;
export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type TimeEntry = typeof timeEntries.$inferSelect;
export type InsertTimeEntry = z.infer<typeof insertTimeEntrySchema>;
export type DailyReport = typeof dailyReports.$inferSelect;
export type InsertDailyReport = z.infer<typeof insertDailyReportSchema>;
export type Favorite = typeof favorites.$inferSelect;
export type InsertFavorite = z.infer<typeof insertFavoriteSchema>;
export type HiddenTodo = typeof hiddenTodos.$inferSelect;
export type InsertHiddenTodo = z.infer<typeof insertHiddenTodoSchema>;
export type HiddenTask = typeof hiddenTasks.$inferSelect;
export type InsertHiddenTask = z.infer<typeof insertHiddenTaskSchema>;
export type Todo = typeof todos.$inferSelect;
export type InsertTodo = z.infer<typeof insertTodoSchema>;
export type Department = typeof departments.$inferSelect;
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;

// Enhanced task type that includes todo information for display purposes
export type TaskWithTodo = Task & { todo?: Todo | null };

// Enhanced time entry types that include task and todo information
export type TimeEntryWithTask = TimeEntry & { 
  task: Task | null; 
  employee?: Employee | null;
};

export type TimeEntryWithTaskTodo = TimeEntry & { 
  task: TaskWithTodo | null; 
  todo?: Todo | null;
  employee?: Employee | null;
};

// Enhanced time entry type that includes direct todo reference
export type TimeEntryWithTodo = TimeEntry & {
  todo?: Todo | null;
  employee?: Employee | null;
};

// Enhanced daily report type that includes detailed time entries with task/todo info
export type DailyReportWithDetails = DailyReport & {
  employee?: Employee | null;
  timeEntries?: TimeEntryWithTaskTodo[];
};