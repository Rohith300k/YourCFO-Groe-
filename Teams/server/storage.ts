import { 
  type User, type InsertUser,
  type Employee, type InsertEmployee,
  type Task, type InsertTask, type TaskWithTodo,
  type TimeEntry, type InsertTimeEntry, type TimeEntryWithTask, type TimeEntryWithTaskTodo,
  type DailyReport, type InsertDailyReport, type DailyReportWithDetails,
  type Team, type InsertTeam,
  type Favorite, type InsertFavorite,
  type HiddenTodo, type InsertHiddenTodo,
  type HiddenTask, type InsertHiddenTask,
  type Todo, type InsertTodo,
  type Department, type InsertDepartment
} from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from 'bcrypt';

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  authenticateUser(username: string, password: string): Promise<User | null>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User>;
  deleteUser(id: string): Promise<boolean>;
  getAllUsers(): Promise<User[]>;
  
  // Employee methods
  getEmployee(id: string): Promise<Employee | undefined>;
  getEmployeeByPhone(phoneNumber: string): Promise<Employee | undefined>;
  createEmployee(employee: InsertEmployee): Promise<Employee>;
  updateEmployee(id: string, updates: Partial<InsertEmployee>): Promise<Employee>;
  deleteEmployee(id: string): Promise<boolean>;
  getAllEmployees(): Promise<Employee[]>;
  
  // Task methods
  getTask(id: string): Promise<Task | undefined>;
  getTasksByEmployee(employeeId: string): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, updates: Partial<InsertTask>): Promise<Task>;
  deleteTask(id: string): Promise<boolean>;
  getAllTasks(): Promise<Task[]>;
  
  // Task methods with todo information
  getTaskWithTodo(id: string): Promise<TaskWithTodo | undefined>;
  getTasksByEmployeeWithTodos(employeeId: string): Promise<TaskWithTodo[]>;
  getAllTasksWithTodos(): Promise<TaskWithTodo[]>;
  
  // Time entry methods
  getTimeEntry(id: string): Promise<TimeEntry | undefined>;
  getTimeEntriesByEmployee(employeeId: string, date?: string): Promise<TimeEntry[]>;
  createTimeEntry(entry: InsertTimeEntry): Promise<TimeEntry>;
  updateTimeEntry(id: string, updates: Partial<InsertTimeEntry>): Promise<TimeEntry>;
  deleteTimeEntry(id: string): Promise<boolean>;
  getAllTimeEntries(): Promise<TimeEntry[]>;
  
  // Enriched time entry methods - include task and todo information
  getTimeEntryWithTaskTodo(id: string): Promise<TimeEntryWithTaskTodo | undefined>;
  getTimeEntriesByEmployeeWithTaskTodo(employeeId: string, date?: string): Promise<TimeEntryWithTaskTodo[]>;
  getAllTimeEntriesWithTaskTodo(): Promise<TimeEntryWithTaskTodo[]>;
  
  // Daily report methods
  getDailyReport(id: string): Promise<DailyReport | undefined>;
  getDailyReportByEmployeeAndDate(employeeId: string, date: Date): Promise<DailyReport | undefined>;
  createDailyReport(report: InsertDailyReport): Promise<DailyReport>;
  updateDailyReport(id: string, updates: Partial<InsertDailyReport>): Promise<DailyReport>;
  
  // Enriched daily report methods - include employee and time entries with task/todo info
  getDailyReportWithDetails(id: string): Promise<DailyReportWithDetails | undefined>;
  getDailyReportsByEmployeeWithDetails(employeeId: string, dateRange?: { start: Date; end: Date }): Promise<DailyReportWithDetails[]>;
  getAllDailyReportsWithDetails(): Promise<DailyReportWithDetails[]>;
  
  // Team methods
  getTeam(id: string): Promise<Team | undefined>;
  getAllTeams(): Promise<Team[]>;
  createTeam(team: InsertTeam): Promise<Team>;
  updateTeam(id: string, updates: Partial<InsertTeam>): Promise<Team>;
  deleteTeam(id: string): Promise<boolean>;
  
  // Department methods
  getDepartment(id: string): Promise<Department | undefined>;
  getDepartmentByName(name: string): Promise<Department | undefined>;
  getAllDepartments(): Promise<Department[]>;
  createDepartment(department: InsertDepartment): Promise<Department>;
  updateDepartment(id: string, updates: Partial<InsertDepartment>): Promise<Department>;
  deleteDepartment(id: string): Promise<boolean>;
  
  // Favorite methods
  getFavoritesByEmployee(employeeId: string): Promise<Favorite[]>;
  addFavorite(favorite: InsertFavorite): Promise<Favorite>;
  removeFavorite(employeeId: string, taskId: string): Promise<boolean>;
  isFavorite(employeeId: string, taskId: string): Promise<boolean>;
  
  // Todo methods
  getTodo(id: string): Promise<Todo | undefined>;
  createTodo(todo: InsertTodo): Promise<Todo>;
  updateTodo(id: string, updates: Partial<InsertTodo>): Promise<Todo>;
  deleteTodo(id: string): Promise<boolean>;
  getAllTodos(): Promise<Todo[]>;
  getTodosByDepartment(department: string): Promise<Todo[]>;
  getTodosByEmployee(employeeId: string): Promise<Todo[]>;
  linkTasksToTodo(todoId: string, taskIds: string[]): Promise<boolean>;
  
  // Todo visibility methods (hide/unhide for user-specific views)
  getAllTodosForEmployee(employeeId: string): Promise<Todo[]>; // Get todos not hidden by this employee
  getTodosByDepartmentForEmployee(department: string, employeeId: string): Promise<Todo[]>; // Get department todos not hidden by this employee
  hideTodoForEmployee(employeeId: string, todoId: string): Promise<boolean>;
  unhideTodoForEmployee(employeeId: string, todoId: string): Promise<boolean>;
  hideTaskForEmployee(employeeId: string, taskId: string): Promise<boolean>;
  unhideTaskForEmployee(employeeId: string, taskId: string): Promise<boolean>;
  getTasksByEmployeeWithTodosFiltered(employeeId: string, requestingEmployeeId: string): Promise<TaskWithTodo[]>;
  getAllTasksWithTodosFiltered(requestingEmployeeId: string): Promise<TaskWithTodo[]>;
  getHiddenTasksForEmployee(employeeId: string): Promise<TaskWithTodo[]>;
  isTodoHiddenByEmployee(employeeId: string, todoId: string): Promise<boolean>;
  getHiddenTodosForEmployee(employeeId: string): Promise<Todo[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private employees: Map<string, Employee>;
  private tasks: Map<string, Task>;
  private timeEntries: Map<string, TimeEntry>;
  private dailyReports: Map<string, DailyReport>;
  private teams: Map<string, Team>;
  private favorites: Map<string, Favorite>;
  private todos: Map<string, Todo>;
  private departments: Map<string, Department>;
  private hiddenTodos: Map<string, HiddenTodo>;
  private hiddenTasks: Map<string, HiddenTask>;
  private readonly saltRounds = 12;

  constructor() {
    this.users = new Map();
    this.employees = new Map();
    this.tasks = new Map();
    this.timeEntries = new Map();
    this.dailyReports = new Map();
    this.teams = new Map();
    this.favorites = new Map();
    this.todos = new Map();
    this.departments = new Map();
    this.hiddenTodos = new Map();
    this.hiddenTasks = new Map();
    
    // Initialize with some sample data
    this.initializeSampleData();
  }

  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  private async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  private async initializeSampleData() {
    // ALWAYS load existing data from database in both development and production
    console.log(`${process.env.NODE_ENV || 'development'} mode: Loading existing data from database`);
    
    // Load ALL existing data from database into memory
    try {
      const { db } = await import("./db");
      const { employees, tasks, timeEntries, dailyReports, teams, favorites, todos, hiddenTodos } = await import("@shared/schema");
      
      // Load employees
      const existingEmployees = await db.select().from(employees);
      for (const emp of existingEmployees) {
        this.employees.set(emp.id, emp);
      }
      console.log(`Loaded ${existingEmployees.length} existing employees from database`);
      
      // Load tasks
      const existingTasks = await db.select().from(tasks);
      for (const task of existingTasks) {
        this.tasks.set(task.id, task);
      }
      console.log(`Loaded ${existingTasks.length} existing tasks from database`);
      
      // Load time entries
      const existingTimeEntries = await db.select().from(timeEntries);
      for (const entry of existingTimeEntries) {
        this.timeEntries.set(entry.id, entry);
      }
      console.log(`Loaded ${existingTimeEntries.length} existing time entries from database`);
      
      // Load daily reports
      const existingReports = await db.select().from(dailyReports);
      for (const report of existingReports) {
        this.dailyReports.set(report.id, report);
      }
      console.log(`Loaded ${existingReports.length} existing daily reports from database`);
      
      // Load teams (table may not exist yet)
      try {
        const existingTeams = await db.select().from(teams);
        for (const team of existingTeams) {
          this.teams.set(team.id, team);
        }
        console.log(`Loaded ${existingTeams.length} existing teams from database`);
      } catch (teamError) {
        console.log('Teams table not found, will create sample teams');
      }
      
      // Load favorites (table may not exist yet)
      try {
        const existingFavorites = await db.select().from(favorites);
        for (const favorite of existingFavorites) {
          this.favorites.set(favorite.id, favorite);
        }
        console.log(`Loaded ${existingFavorites.length} existing favorites from database`);
      } catch (favoritesError) {
        console.log('Favorites table not found, will be created when needed');
      }
      
      // Load todos (table may not exist yet)
      try {
        const existingTodos = await db.select().from(todos);
        for (const todo of existingTodos) {
          this.todos.set(todo.id, todo);
        }
        console.log(`Loaded ${existingTodos.length} existing todos from database`);
      } catch (todosError) {
        console.log('Todos table not found, will be created when needed');
      }
      
      // Load hidden todos (table may not exist yet)
      try {
        const existingHiddenTodos = await db.select().from(hiddenTodos);
        for (const hiddenTodo of existingHiddenTodos) {
          this.hiddenTodos.set(hiddenTodo.id, hiddenTodo);
        }
        console.log(`Loaded ${existingHiddenTodos.length} existing hidden todos from database`);
      } catch (hiddenTodosError) {
        console.log('Hidden todos table not found, will be created when needed');
      }

      // Load hidden tasks (table may not exist yet)
      try {
        const { hiddenTasks } = await import("@shared/schema");
        const existingHiddenTasks = await db.select().from(hiddenTasks);
        for (const hiddenTask of existingHiddenTasks) {
          this.hiddenTasks.set(hiddenTask.id, hiddenTask);
        }
        console.log(`Loaded ${existingHiddenTasks.length} existing hidden tasks from database`);
      } catch (hiddenTasksError) {
        console.log('Hidden tasks table not found, will be created when needed');
      }
      
    } catch (error) {
      console.log('Database loading error (continuing with sample data):', error);
    }

    // Only create sample data in development mode to prevent security backdoors
    if (process.env.NODE_ENV === 'production') {
      console.log('Production mode: Skipping sample data creation for security');
      return;
    }
    
    // Create sample departments first (required for todos and employees)
    const kgenDepartment = await this.createDepartment({
      name: "Kgen",
      description: "Main department for Kgen operations",
      active: true
    });

    // Create additional sample departments
    const administrationDept = await this.createDepartment({
      name: "Administration",
      description: "Administrative department",
      active: true
    });

    const engineeringDept = await this.createDepartment({
      name: "Engineering",
      description: "Engineering and development department", 
      active: true
    });

    // Create sample teams
    const alphaTeam = await this.createTeam({
      name: "Alpha Team",
      description: "Frontend Development Team",
      color: "blue"
    });
    
    const betaTeam = await this.createTeam({
      name: "Beta Team",
      description: "Backend Development Team", 
      color: "green"
    });
    
    // Create sample admin users (DEVELOPMENT ONLY)
    const sampleUsers = [
      {
        username: "admin",
        password: "admin123",
        email: "admin@mrtracker.com",
        fullName: "Admin User",
        role: "admin" as const,
        teamId: alphaTeam.id,
        isActive: true
      },
      {
        username: "teamlead",
        password: "teamlead123", 
        email: "teamlead@mrtracker.com",
        fullName: "Team Leader",
        role: "team_lead" as const,
        teamId: betaTeam.id,
        isActive: true
      },
      {
        username: "john.doe",
        password: "user123",
        email: "john.doe@mrtracker.com", 
        fullName: "John Doe",
        role: "user" as const,
        teamId: alphaTeam.id,
        isActive: true
      }
    ];
    
    for (const user of sampleUsers) {
      await this.createUser(user);
    }
    
    // Create admin employee with phone 6304079325 (only if not exists)
    const currentEmployees = Array.from(this.employees.values());
    if (!currentEmployees.some(emp => emp.phoneNumber === '6304079325')) {
      await this.createEmployee({
        name: "System Administrator", 
        phoneNumber: "6304079325",
        department: "Administration",
        designation: "System Administrator",
        isActive: true
      });
    }
    
    // No other sample employees - start with clean data
    // Real employees will be created through the admin interface
    
    // Initialize admin user for secure access
    await this.createUser({
      username: 'admin',
      password: 'admin123',
      fullName: 'System Administrator',
      role: 'admin',
      email: 'admin@company.com'
    });

    // Link admin user to existing employee with phone 6304079325
    const adminUser = await this.getUserByUsername('admin');
    const existingEmployee = await this.getEmployeeByPhone('6304079325');
    if (adminUser && existingEmployee) {
      await this.updateEmployee(existingEmployee.id, {
        name: 'System Administrator'
      });
    }
    console.log('Admin user created and linked to employee');

    // Sample todo creation removed - keeping system clean without demo data
  }

  // Sample data initialization method removed - keeping system clean without demo data

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async authenticateUser(username: string, password: string): Promise<User | null> {
    const user = await this.getUserByUsername(username);
    if (!user || !user.isActive) {
      return null;
    }
    
    const isPasswordValid = await this.verifyPassword(password, user.password);
    if (!isPasswordValid) {
      return null;
    }
    
    // Update last login
    const updatedUser = { ...user, lastLoginAt: new Date() };
    this.users.set(user.id, updatedUser);
    
    return updatedUser;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const hashedPassword = await this.hashPassword(insertUser.password);
    const user: User = { 
      ...insertUser, 
      id, 
      password: hashedPassword,
      role: insertUser.role || 'user',
      isActive: insertUser.isActive ?? true,
      createdAt: new Date(),
      lastLoginAt: null,
      email: insertUser.email || null,
      teamId: insertUser.teamId || null,
      profilePhoto: insertUser.profilePhoto || null,
      designation: insertUser.designation || null
    };
    this.users.set(id, user);
    return user;
  }
  
  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error('User not found');
    
    // Hash password if it's being updated
    let finalUpdates = { ...updates };
    if (updates.password) {
      finalUpdates.password = await this.hashPassword(updates.password);
    }
    
    const updatedUser = { ...user, ...finalUpdates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }
  
  async deleteUser(id: string): Promise<boolean> {
    return this.users.delete(id);
  }
  
  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  // Employee methods
  async getEmployee(id: string): Promise<Employee | undefined> {
    return this.employees.get(id);
  }
  
  async getEmployeeByPhone(phoneNumber: string): Promise<Employee | undefined> {
    return Array.from(this.employees.values()).find(
      (employee) => employee.phoneNumber === phoneNumber
    );
  }

  async authenticateEmployee(phoneNumber: string): Promise<Employee | null> {
    const employee = await this.getEmployeeByPhone(phoneNumber);
    if (!employee || !employee.isActive) {
      return null;
    }
    
    // Employee found and active
    return employee;
  }

  async authenticateByPhone(phoneNumber: string): Promise<{ employee: Employee, isAdmin: boolean } | null> {
    console.log(`[AUTH DEBUG] Attempting authentication for phone: ${phoneNumber}`);
    console.log(`[AUTH DEBUG] Total employees in memory: ${this.employees.size}`);
    
    // Log all phone numbers in memory for debugging
    const allPhoneNumbers = Array.from(this.employees.values()).map(emp => emp.phoneNumber);
    console.log(`[AUTH DEBUG] Available phone numbers:`, allPhoneNumbers);
    
    const employee = await this.getEmployeeByPhone(phoneNumber);
    console.log(`[AUTH DEBUG] Found employee:`, employee ? `${employee.name} (${employee.phoneNumber})` : 'null');
    
    if (!employee || !employee.isActive) {
      console.log(`[AUTH DEBUG] Authentication failed: employee=${!!employee}, isActive=${employee?.isActive}`);
      return null;
    }
    
    // Grant admin access for the designated admin phone number
    const isAdmin = phoneNumber === '6304079325';
    console.log(`[AUTH DEBUG] Authentication successful for ${employee.name}, isAdmin: ${isAdmin}`);
    
    return { employee, isAdmin };
  }

  async createEmployee(insertEmployee: InsertEmployee): Promise<Employee> {
    const id = randomUUID();
    const employee: Employee = { 
      ...insertEmployee, 
      id, 
      createdAt: new Date(),
      isActive: insertEmployee.isActive ?? true,
      profilePhoto: insertEmployee.profilePhoto || null,
      mobileNumber: insertEmployee.mobileNumber || null,
      outlookEmail: insertEmployee.outlookEmail || null,
      whatsappNumber: insertEmployee.whatsappNumber || null,
      telegramChatId: insertEmployee.telegramChatId || null,
      telegramUsername: insertEmployee.telegramUsername || null,
      designation: insertEmployee.designation || null,
      managerId: insertEmployee.managerId || null
    };
    
    // Save to both memory and database
    this.employees.set(id, employee);
    
    // Persist to database
    try {
      const { db } = await import("./db");
      const { employees } = await import("@shared/schema");
      await db.insert(employees).values(employee);
      console.log(`Employee ${employee.name} saved to database`);
    } catch (error) {
      console.error('Failed to save employee to database:', error);
      // Remove from memory if database save failed
      this.employees.delete(id);
      throw new Error('Failed to create employee');
    }
    
    return employee;
  }
  
  async updateEmployee(id: string, updates: Partial<InsertEmployee>): Promise<Employee> {
    const employee = this.employees.get(id);
    if (!employee) throw new Error('Employee not found');
    const updatedEmployee = { ...employee, ...updates };
    
    // Update in both memory and database
    this.employees.set(id, updatedEmployee);
    
    // Persist to database
    try {
      const { db } = await import("./db");
      const { employees } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      await db.update(employees).set(updates).where(eq(employees.id, id));
      console.log(`Employee ${updatedEmployee.name} updated in database`);
    } catch (error) {
      console.error('Failed to update employee in database:', error);
      // Revert memory change if database update failed
      this.employees.set(id, employee);
      throw new Error('Failed to update employee');
    }
    
    return updatedEmployee;
  }
  
  async deleteEmployee(id: string): Promise<boolean> {
    const employee = this.employees.get(id);
    if (!employee) return false;
    
    // Cascade delete all related data first, then delete employee
    try {
      const { db } = await import("./db");
      const { employees, tasks, timeEntries, favorites, dailyReports } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      
      console.log(`Cascading delete for employee ${employee.name} (${id})`);
      
      // 1. Delete all favorites by this employee
      try {
        await db.delete(favorites).where(eq(favorites.employeeId, id));
        console.log(`Deleted favorites for employee ${id}`);
      } catch (error) {
        console.log(`No favorites to delete for employee ${id}`);
      }
      
      // 2. Delete all time entries by this employee
      try {
        await db.delete(timeEntries).where(eq(timeEntries.employeeId, id));
        console.log(`Deleted time entries for employee ${id}`);
      } catch (error) {
        console.log(`No time entries to delete for employee ${id}`);
      }
      
      // 3. Delete all tasks assigned to this employee
      try {
        await db.delete(tasks).where(eq(tasks.employeeId, id));
        console.log(`Deleted tasks for employee ${id}`);
      } catch (error) {
        console.log(`No tasks to delete for employee ${id}`);
      }
      
      // 4. Delete all daily reports for this employee
      try {
        await db.delete(dailyReports).where(eq(dailyReports.employeeId, id));
        console.log(`Deleted daily reports for employee ${id}`);
      } catch (error) {
        console.log(`No daily reports to delete for employee ${id}`);
      }
      
      // 5. Finally delete the employee
      await db.delete(employees).where(eq(employees.id, id));
      console.log(`Employee ${employee.name} and all related data deleted from database`);
      
      // Remove from memory only after successful database deletion
      const memoryDeleted = this.employees.delete(id);
      
      // Also remove related data from memory caches
      this.tasks = new Map(Array.from(this.tasks.entries()).filter(([taskId, task]) => task.employeeId !== id));
      this.timeEntries = new Map(Array.from(this.timeEntries.entries()).filter(([entryId, entry]) => entry.employeeId !== id));
      this.favorites = new Map(Array.from(this.favorites.entries()).filter(([favId, fav]) => fav.employeeId !== id));
      
      return memoryDeleted;
    } catch (error) {
      console.error('Failed to delete employee from database:', error);
      throw new Error('Failed to delete employee. Database error occurred.');
    }
  }

  async getAllEmployees(): Promise<Employee[]> {
    return Array.from(this.employees.values());
  }

  // Task methods
  async getTask(id: string): Promise<Task | undefined> {
    return this.tasks.get(id);
  }
  
  async getTasksByEmployee(employeeId: string): Promise<Task[]> {
    return Array.from(this.tasks.values()).filter(task => task.employeeId === employeeId);
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const id = randomUUID();
    const task: Task = { 
      ...insertTask, 
      id, 
      createdAt: new Date(),
      completedAt: null,
      description: insertTask.description || null,
      status: insertTask.status || 'pending',
      taskGroup: insertTask.taskGroup || null,
      subGroup: insertTask.subGroup || null,
      subSubGroup: insertTask.subSubGroup || null,
      estimatedHours: insertTask.estimatedHours || null,
      actualHours: insertTask.actualHours || null,
      dueDate: insertTask.dueDate || null,
      priority: insertTask.priority || 'medium',
      todoId: insertTask.todoId || null
    };
    
    // Save to both memory and database
    this.tasks.set(id, task);
    
    // Persist to database
    try {
      const { db } = await import("./db");
      const { tasks } = await import("@shared/schema");
      await db.insert(tasks).values(task);
      console.log(`Task ${task.title} saved to database`);
    } catch (error) {
      console.error('Failed to save task to database:', error);
      // Remove from memory if database save failed
      this.tasks.delete(id);
      throw new Error('Failed to create task');
    }
    
    return task;
  }
  
  async updateTask(id: string, updates: Partial<InsertTask>): Promise<Task> {
    const task = this.tasks.get(id);
    if (!task) throw new Error('Task not found');
    const updatedTask = { ...task, ...updates };
    if (updates.status === 'completed' && !task.completedAt) {
      updatedTask.completedAt = new Date();
    }
    this.tasks.set(id, updatedTask);
    return updatedTask;
  }
  
  async deleteTask(id: string): Promise<boolean> {
    return this.tasks.delete(id);
  }
  
  async getAllTasks(): Promise<Task[]> {
    return Array.from(this.tasks.values());
  }

  // Enhanced task methods with todo information
  async getTaskWithTodo(id: string): Promise<TaskWithTodo | undefined> {
    const task = this.tasks.get(id);
    if (!task) return undefined;
    
    const todo = task.todoId ? this.todos.get(task.todoId) : null;
    return { ...task, todo };
  }
  
  async getTasksByEmployeeWithTodos(employeeId: string): Promise<TaskWithTodo[]> {
    const tasks = Array.from(this.tasks.values()).filter(task => task.employeeId === employeeId);
    return tasks.map(task => {
      const todo = task.todoId ? this.todos.get(task.todoId) : null;
      return { ...task, todo };
    });
  }

  async getAllTasksWithTodos(): Promise<TaskWithTodo[]> {
    const tasks = Array.from(this.tasks.values());
    return tasks.map(task => {
      const todo = task.todoId ? this.todos.get(task.todoId) : null;
      return { ...task, todo };
    });
  }

  // Time entry methods
  async getTimeEntry(id: string): Promise<TimeEntry | undefined> {
    return this.timeEntries.get(id);
  }
  
  async getTimeEntriesByEmployee(employeeId: string, date?: string): Promise<TimeEntry[]> {
    const entries = Array.from(this.timeEntries.values()).filter(entry => entry.employeeId === employeeId);
    if (date) {
      const targetDate = new Date(date);
      return entries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate.toDateString() === targetDate.toDateString();
      });
    }
    return entries;
  }

  async createTimeEntry(insertTimeEntry: InsertTimeEntry): Promise<TimeEntry> {
    const id = randomUUID();
    const timeEntry: TimeEntry = { 
      ...insertTimeEntry, 
      id, 
      createdAt: new Date(),
      description: insertTimeEntry.description || null,
      taskId: insertTimeEntry.taskId || null,
      todoId: insertTimeEntry.todoId || null,
      date: insertTimeEntry.date || new Date()
    };
    
    // Save to both memory and database
    this.timeEntries.set(id, timeEntry);
    
    // Persist to database
    try {
      const { db } = await import("./db");
      const { timeEntries } = await import("@shared/schema");
      await db.insert(timeEntries).values(timeEntry);
      console.log(`Time entry for ${timeEntry.hours}h saved to database`);
    } catch (error) {
      console.error('Failed to save time entry to database:', error);
      // Remove from memory if database save failed
      this.timeEntries.delete(id);
      throw new Error('Failed to create time entry');
    }
    
    return timeEntry;
  }
  
  async updateTimeEntry(id: string, updates: Partial<InsertTimeEntry>): Promise<TimeEntry> {
    const timeEntry = this.timeEntries.get(id);
    if (!timeEntry) throw new Error('Time entry not found');
    const updatedTimeEntry = { ...timeEntry, ...updates };
    this.timeEntries.set(id, updatedTimeEntry);
    return updatedTimeEntry;
  }
  
  async deleteTimeEntry(id: string): Promise<boolean> {
    return this.timeEntries.delete(id);
  }
  
  async getAllTimeEntries(): Promise<TimeEntry[]> {
    return Array.from(this.timeEntries.values());
  }

  // Enriched time entry methods - include task and todo information
  async getTimeEntryWithTaskTodo(id: string): Promise<TimeEntryWithTaskTodo | undefined> {
    const timeEntry = this.timeEntries.get(id);
    if (!timeEntry) return undefined;

    const task = timeEntry.taskId ? await this.getTaskWithTodo(timeEntry.taskId) : null;
    const employee = await this.getEmployee(timeEntry.employeeId);

    return {
      ...timeEntry,
      task: task || null,
      employee: employee || null
    };
  }

  async getTimeEntriesByEmployeeWithTaskTodo(employeeId: string, date?: string): Promise<TimeEntryWithTaskTodo[]> {
    const baseEntries = await this.getTimeEntriesByEmployee(employeeId, date);
    const enrichedEntries: TimeEntryWithTaskTodo[] = [];

    for (const entry of baseEntries) {
      const enrichedEntry = await this.getTimeEntryWithTaskTodo(entry.id);
      if (enrichedEntry) {
        enrichedEntries.push(enrichedEntry);
      }
    }

    return enrichedEntries;
  }

  async getAllTimeEntriesWithTaskTodo(): Promise<TimeEntryWithTaskTodo[]> {
    const baseEntries = await this.getAllTimeEntries();
    const enrichedEntries: TimeEntryWithTaskTodo[] = [];

    for (const entry of baseEntries) {
      const enrichedEntry = await this.getTimeEntryWithTaskTodo(entry.id);
      if (enrichedEntry) {
        enrichedEntries.push(enrichedEntry);
      }
    }

    return enrichedEntries;
  }

  // Daily report methods
  async getDailyReport(id: string): Promise<DailyReport | undefined> {
    return this.dailyReports.get(id);
  }
  
  async getDailyReportByEmployeeAndDate(employeeId: string, date: Date): Promise<DailyReport | undefined> {
    return Array.from(this.dailyReports.values()).find(report => {
      return report.employeeId === employeeId && 
             new Date(report.date).toDateString() === date.toDateString();
    });
  }

  async createDailyReport(insertDailyReport: InsertDailyReport): Promise<DailyReport> {
    const id = randomUUID();
    const dailyReport: DailyReport = { 
      ...insertDailyReport, 
      id, 
      createdAt: new Date(),
      additionalActivities: insertDailyReport.additionalActivities || null
    };
    this.dailyReports.set(id, dailyReport);
    return dailyReport;
  }
  
  async updateDailyReport(id: string, updates: Partial<InsertDailyReport>): Promise<DailyReport> {
    const dailyReport = this.dailyReports.get(id);
    if (!dailyReport) throw new Error('Daily report not found');
    const updatedDailyReport = { ...dailyReport, ...updates };
    this.dailyReports.set(id, updatedDailyReport);
    return updatedDailyReport;
  }

  // Enriched daily report methods - include employee and time entries with task/todo info
  async getDailyReportWithDetails(id: string): Promise<DailyReportWithDetails | undefined> {
    const dailyReport = this.dailyReports.get(id);
    if (!dailyReport) return undefined;

    const employee = await this.getEmployee(dailyReport.employeeId);
    const timeEntries = await this.getTimeEntriesByEmployeeWithTaskTodo(
      dailyReport.employeeId,
      dailyReport.date.toISOString().split('T')[0]
    );

    return {
      ...dailyReport,
      employee: employee || null,
      timeEntries
    };
  }

  async getDailyReportsByEmployeeWithDetails(
    employeeId: string, 
    dateRange?: { start: Date; end: Date }
  ): Promise<DailyReportWithDetails[]> {
    const reports = Array.from(this.dailyReports.values()).filter(report => {
      if (report.employeeId !== employeeId) return false;
      
      if (dateRange) {
        const reportDate = new Date(report.date);
        return reportDate >= dateRange.start && reportDate <= dateRange.end;
      }
      
      return true;
    });

    const enrichedReports: DailyReportWithDetails[] = [];
    
    for (const report of reports) {
      const enrichedReport = await this.getDailyReportWithDetails(report.id);
      if (enrichedReport) {
        enrichedReports.push(enrichedReport);
      }
    }

    return enrichedReports;
  }

  async getAllDailyReportsWithDetails(): Promise<DailyReportWithDetails[]> {
    const reports = Array.from(this.dailyReports.values());
    const enrichedReports: DailyReportWithDetails[] = [];

    for (const report of reports) {
      const enrichedReport = await this.getDailyReportWithDetails(report.id);
      if (enrichedReport) {
        enrichedReports.push(enrichedReport);
      }
    }

    return enrichedReports;
  }

  // Team methods
  async getTeam(id: string): Promise<Team | undefined> {
    return this.teams.get(id);
  }
  
  async getAllTeams(): Promise<Team[]> {
    return Array.from(this.teams.values());
  }

  async createTeam(insertTeam: InsertTeam): Promise<Team> {
    const id = randomUUID();
    const team: Team = { 
      ...insertTeam, 
      id, 
      createdAt: new Date(),
      description: insertTeam.description || null,
      color: insertTeam.color || null
    };
    this.teams.set(id, team);
    return team;
  }
  
  async updateTeam(id: string, updates: Partial<InsertTeam>): Promise<Team> {
    const team = this.teams.get(id);
    if (!team) throw new Error('Team not found');
    const updatedTeam = { ...team, ...updates };
    this.teams.set(id, updatedTeam);
    return updatedTeam;
  }
  
  async deleteTeam(id: string): Promise<boolean> {
    return this.teams.delete(id);
  }

  // Department methods
  async getDepartment(id: string): Promise<Department | undefined> {
    return this.departments.get(id);
  }

  async getDepartmentByName(name: string): Promise<Department | undefined> {
    return Array.from(this.departments.values()).find(dept => dept.name === name);
  }
  
  async getAllDepartments(): Promise<Department[]> {
    return Array.from(this.departments.values()).filter(dept => dept.active);
  }

  async createDepartment(insertDepartment: InsertDepartment): Promise<Department> {
    const id = randomUUID();
    const department: Department = { 
      ...insertDepartment, 
      id, 
      createdAt: new Date(),
      active: insertDepartment.active ?? true,
      description: insertDepartment.description || null
    };
    this.departments.set(id, department);
    return department;
  }
  
  async updateDepartment(id: string, updates: Partial<InsertDepartment>): Promise<Department> {
    const department = this.departments.get(id);
    if (!department) throw new Error('Department not found');
    const updatedDepartment = { ...department, ...updates };
    this.departments.set(id, updatedDepartment);
    return updatedDepartment;
  }
  
  async deleteDepartment(id: string): Promise<boolean> {
    return this.departments.delete(id);
  }

  // Favorite methods implementation
  async getFavoritesByEmployee(employeeId: string): Promise<Favorite[]> {
    return Array.from(this.favorites.values()).filter(fav => fav.employeeId === employeeId);
  }

  async addFavorite(insertFavorite: InsertFavorite): Promise<Favorite> {
    const id = randomUUID();
    const favorite: Favorite = {
      ...insertFavorite,
      id,
      createdAt: new Date()
    };
    
    // Store in memory cache
    this.favorites.set(id, favorite);
    
    // Persist to database 
    try {
      const { db } = await import("./db");
      const { favorites } = await import("@shared/schema");
      await db.insert(favorites).values(favorite);
      console.log(`Favorite for employee ${favorite.employeeId} task ${favorite.taskId} saved to database`);
    } catch (error) {
      console.error('Failed to save favorite to database:', error);
      // Remove from memory cache if database save failed
      this.favorites.delete(id);
      throw error;
    }
    
    return favorite;
  }

  async removeFavorite(employeeId: string, taskId: string): Promise<boolean> {
    const favoriteToRemove = Array.from(this.favorites.entries()).find(([_, fav]) => 
      fav.employeeId === employeeId && fav.taskId === taskId
    );
    
    if (favoriteToRemove) {
      const [favoriteId, favorite] = favoriteToRemove;
      
      // Remove from memory cache
      const removed = this.favorites.delete(favoriteId);
      
      // Remove from database
      try {
        const { db } = await import("./db");
        const { favorites } = await import("@shared/schema");
        const { eq, and } = await import("drizzle-orm");
        await db.delete(favorites).where(
          and(
            eq(favorites.employeeId, employeeId),
            eq(favorites.taskId, taskId)
          )
        );
        console.log(`Favorite for employee ${employeeId} task ${taskId} removed from database`);
      } catch (error) {
        console.error('Failed to remove favorite from database:', error);
        // Re-add to memory cache if database removal failed
        this.favorites.set(favoriteId, favorite);
        throw error;
      }
      
      return removed;
    }
    return false;
  }

  async isFavorite(employeeId: string, taskId: string): Promise<boolean> {
    return Array.from(this.favorites.values()).some(fav => 
      fav.employeeId === employeeId && fav.taskId === taskId
    );
  }

  // Todo methods implementation
  async getTodo(id: string): Promise<Todo | undefined> {
    return this.todos.get(id);
  }

  async createTodo(insertTodo: InsertTodo & { department?: string }): Promise<Todo> {
    const id = randomUUID();
    const todo: Todo = {
      ...insertTodo,
      id,
      department: insertTodo.department || "General", // Default department if not provided
      active: insertTodo.active ?? true,
      subgroup: insertTodo.subgroup || null,
      employeeId: insertTodo.employeeId || null,
      estimatedHours: insertTodo.estimatedHours || null,
      description: insertTodo.description || null,
      createdAt: new Date()
    };

    // Save to both memory and database
    this.todos.set(id, todo);

    // Persist to database
    try {
      const { db } = await import("./db");
      const { todos } = await import("@shared/schema");
      await db.insert(todos).values(todo);
      console.log(`Todo ${todo.name} saved to database`);
    } catch (error) {
      console.error('Failed to save todo to database:', error);
      // Remove from memory if database save failed
      this.todos.delete(id);
      throw new Error('Failed to create todo');
    }

    return todo;
  }

  async updateTodo(id: string, updates: Partial<InsertTodo>): Promise<Todo> {
    const todo = this.todos.get(id);
    if (!todo) throw new Error('Todo not found');
    
    const updatedTodo = { ...todo, ...updates };

    // Update in both memory and database
    this.todos.set(id, updatedTodo);

    // Persist to database
    try {
      const { db } = await import("./db");
      const { todos } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      await db.update(todos).set(updates).where(eq(todos.id, id));
      console.log(`Todo ${updatedTodo.name} updated in database`);
    } catch (error) {
      console.error('Failed to update todo in database:', error);
      // Revert memory change if database update failed
      this.todos.set(id, todo);
      throw new Error('Failed to update todo');
    }

    return updatedTodo;
  }

  async deleteTodo(id: string): Promise<boolean> {
    const todo = this.todos.get(id);
    if (!todo) return false;

    // Cascade delete - remove todo references from tasks first, then delete todo
    try {
      const { db } = await import("./db");
      const { todos, tasks } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");

      console.log(`Cascading delete for todo ${todo.name} (${id})`);

      // 1. Remove todo references from all tasks that reference this todo
      try {
        await db.update(tasks).set({ todoId: null }).where(eq(tasks.todoId, id));
        console.log(`Removed todo references from tasks for todo ${id}`);
      } catch (error) {
        console.log(`No task references to remove for todo ${id}`);
      }

      // 2. Finally delete the todo
      await db.delete(todos).where(eq(todos.id, id));
      console.log(`Todo ${todo.name} and all references deleted from database`);

      // Remove from memory only after successful database deletion
      const memoryDeleted = this.todos.delete(id);

      // Also remove todo references from memory cache of tasks
      const tasksArray = Array.from(this.tasks.entries());
      for (const [taskId, task] of tasksArray) {
        if (task.todoId === id) {
          const updatedTask = { ...task, todoId: null };
          this.tasks.set(taskId, updatedTask);
        }
      }

      return memoryDeleted;
    } catch (error) {
      console.error('Failed to delete todo from database:', error);
      throw new Error('Failed to delete todo. Database error occurred.');
    }
  }

  async getAllTodos(): Promise<Todo[]> {
    return Array.from(this.todos.values());
  }

  async getTodosByDepartment(department: string): Promise<Todo[]> {
    return Array.from(this.todos.values()).filter(todo => 
      todo.department === department && todo.active
    );
  }

  async getTodosByEmployee(employeeId: string): Promise<Todo[]> {
    return Array.from(this.todos.values()).filter(todo => 
      todo.employeeId === employeeId && todo.active
    );
  }


  async linkTasksToTodo(todoId: string, taskIds: string[]): Promise<boolean> {
    const todo = this.todos.get(todoId);
    if (!todo) {
      throw new Error('Todo not found');
    }

    try {
      const { db } = await import("./db");
      const { tasks } = await import("@shared/schema");
      const { eq, inArray } = await import("drizzle-orm");

      // Validate that all task IDs exist
      const existingTasks = Array.from(this.tasks.values()).filter(task => 
        taskIds.includes(task.id)
      );
      
      if (existingTasks.length !== taskIds.length) {
        throw new Error('One or more task IDs do not exist');
      }

      // Update tasks in database to link to the todo
      await db.update(tasks)
        .set({ todoId })
        .where(inArray(tasks.id, taskIds));

      // Update tasks in memory cache
      for (const taskId of taskIds) {
        const task = this.tasks.get(taskId);
        if (task) {
          const updatedTask = { ...task, todoId };
          this.tasks.set(taskId, updatedTask);
        }
      }

      console.log(`Linked ${taskIds.length} tasks to todo ${todo.name}`);
      return true;
    } catch (error) {
      console.error('Failed to link tasks to todo:', error);
      throw new Error('Failed to link tasks to todo');
    }
  }

  // Todo visibility methods (hide/unhide for user-specific views)
  async getAllTodosForEmployee(employeeId: string): Promise<Todo[]> {
    const allTodos = Array.from(this.todos.values()).filter(todo => todo.active);
    const hiddenTodoIds = new Set(
      Array.from(this.hiddenTodos.values())
        .filter(hidden => hidden.employeeId === employeeId)
        .map(hidden => hidden.todoId)
    );
    
    return allTodos.filter(todo => !hiddenTodoIds.has(todo.id));
  }

  async getTodosByDepartmentForEmployee(department: string, employeeId: string): Promise<Todo[]> {
    const departmentTodos = Array.from(this.todos.values()).filter(todo => 
      todo.department === department && todo.active
    );
    const hiddenTodoIds = new Set(
      Array.from(this.hiddenTodos.values())
        .filter(hidden => hidden.employeeId === employeeId)
        .map(hidden => hidden.todoId)
    );
    
    return departmentTodos.filter(todo => !hiddenTodoIds.has(todo.id));
  }

  async hideTodoForEmployee(employeeId: string, todoId: string): Promise<boolean> {
    // Check if todo exists
    const todo = this.todos.get(todoId);
    if (!todo) {
      throw new Error('Todo not found');
    }

    // Check if already hidden
    const existingHidden = Array.from(this.hiddenTodos.values()).find(
      hidden => hidden.employeeId === employeeId && hidden.todoId === todoId
    );
    if (existingHidden) {
      return true; // Already hidden
    }

    try {
      const { db } = await import("./db");
      const { hiddenTodos } = await import("@shared/schema");
      
      const hiddenTodo: HiddenTodo = {
        id: randomUUID(),
        employeeId,
        todoId,
        createdAt: new Date()
      };

      // Insert into database
      await db.insert(hiddenTodos).values(hiddenTodo);
      
      // Add to memory cache
      this.hiddenTodos.set(hiddenTodo.id, hiddenTodo);
      
      console.log(`Todo ${todo.name} hidden for employee ${employeeId}`);
      return true;
    } catch (error) {
      console.error('Failed to hide todo:', error);
      throw new Error('Failed to hide todo');
    }
  }

  async unhideTodoForEmployee(employeeId: string, todoId: string): Promise<boolean> {
    // Find the hidden todo record
    const hiddenTodo = Array.from(this.hiddenTodos.values()).find(
      hidden => hidden.employeeId === employeeId && hidden.todoId === todoId
    );
    
    if (!hiddenTodo) {
      return true; // Not hidden, so already "unhidden"
    }

    try {
      const { db } = await import("./db");
      const { hiddenTodos } = await import("@shared/schema");
      const { eq, and } = await import("drizzle-orm");
      
      // Remove from database
      await db.delete(hiddenTodos).where(
        and(
          eq(hiddenTodos.employeeId, employeeId),
          eq(hiddenTodos.todoId, todoId)
        )
      );
      
      // Remove from memory cache
      this.hiddenTodos.delete(hiddenTodo.id);
      
      const todo = this.todos.get(todoId);
      console.log(`Todo ${todo?.name || todoId} unhidden for employee ${employeeId}`);
      return true;
    } catch (error) {
      console.error('Failed to unhide todo:', error);
      throw new Error('Failed to unhide todo');
    }
  }

  async isTodoHiddenByEmployee(employeeId: string, todoId: string): Promise<boolean> {
    const hiddenTodo = Array.from(this.hiddenTodos.values()).find(
      hidden => hidden.employeeId === employeeId && hidden.todoId === todoId
    );
    return !!hiddenTodo;
  }

  async getHiddenTodosForEmployee(employeeId: string): Promise<Todo[]> {
    const hiddenTodoIds = Array.from(this.hiddenTodos.values())
      .filter(hidden => hidden.employeeId === employeeId)
      .map(hidden => hidden.todoId);
    
    return Array.from(this.todos.values()).filter(todo => 
      hiddenTodoIds.includes(todo.id)
    );
  }

  // Task visibility methods (hide/unhide for user-specific views)
  async hideTaskForEmployee(employeeId: string, taskId: string): Promise<boolean> {
    // Check if task exists
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    // Check if already hidden
    const existingHidden = Array.from(this.hiddenTasks.values()).find(
      hidden => hidden.employeeId === employeeId && hidden.taskId === taskId
    );
    if (existingHidden) {
      return true; // Already hidden
    }

    try {
      const { db } = await import("./db");
      const { hiddenTasks } = await import("@shared/schema");
      
      const hiddenTask: HiddenTask = {
        id: randomUUID(),
        employeeId,
        taskId,
        createdAt: new Date()
      };

      // Insert into database
      await db.insert(hiddenTasks).values(hiddenTask);
      
      // Add to memory cache
      this.hiddenTasks.set(hiddenTask.id, hiddenTask);
      
      console.log(`Task ${task.title} hidden for employee ${employeeId}`);
      return true;
    } catch (error) {
      console.error('Failed to hide task:', error);
      throw new Error('Failed to hide task');
    }
  }

  async unhideTaskForEmployee(employeeId: string, taskId: string): Promise<boolean> {
    // Find the hidden task record
    const hiddenTask = Array.from(this.hiddenTasks.values()).find(
      hidden => hidden.employeeId === employeeId && hidden.taskId === taskId
    );
    
    if (!hiddenTask) {
      return true; // Not hidden, so already "unhidden"
    }

    try {
      const { db } = await import("./db");
      const { hiddenTasks } = await import("@shared/schema");
      const { eq, and } = await import("drizzle-orm");
      
      // Remove from database
      await db.delete(hiddenTasks).where(
        and(
          eq(hiddenTasks.employeeId, employeeId),
          eq(hiddenTasks.taskId, taskId)
        )
      );
      
      // Remove from memory cache
      this.hiddenTasks.delete(hiddenTask.id);
      
      const task = this.tasks.get(taskId);
      console.log(`Task ${task?.title || taskId} unhidden for employee ${employeeId}`);
      return true;
    } catch (error) {
      console.error('Failed to unhide task:', error);
      throw new Error('Failed to unhide task');
    }
  }

  // Task filtering methods that exclude hidden tasks for a specific user
  async getTasksByEmployeeWithTodosFiltered(employeeId: string, requestingEmployeeId: string): Promise<TaskWithTodo[]> {
    // Get all tasks for the employee
    const allTasks = await this.getTasksByEmployeeWithTodos(employeeId);
    
    // Get hidden task IDs for the requesting employee
    const hiddenTaskIds = new Set(
      Array.from(this.hiddenTasks.values())
        .filter(hidden => hidden.employeeId === requestingEmployeeId)
        .map(hidden => hidden.taskId)
    );
    
    // Filter out hidden tasks
    return allTasks.filter(task => !hiddenTaskIds.has(task.id!));
  }

  async getAllTasksWithTodosFiltered(requestingEmployeeId: string): Promise<TaskWithTodo[]> {
    // Get all tasks
    const allTasks = await this.getAllTasksWithTodos();
    
    // Get hidden task IDs for the requesting employee
    const hiddenTaskIds = new Set(
      Array.from(this.hiddenTasks.values())
        .filter(hidden => hidden.employeeId === requestingEmployeeId)
        .map(hidden => hidden.taskId)
    );
    
    // Filter out hidden tasks
    return allTasks.filter(task => !hiddenTaskIds.has(task.id!));
  }

  async getHiddenTasksForEmployee(employeeId: string): Promise<TaskWithTodo[]> {
    // Get hidden task IDs for the employee
    const hiddenTaskIds = Array.from(this.hiddenTasks.values())
      .filter(hidden => hidden.employeeId === employeeId)
      .map(hidden => hidden.taskId);
    
    // Get all tasks with todos
    const allTasks = await this.getAllTasksWithTodos();
    
    // Return only the hidden tasks
    return allTasks.filter(task => hiddenTaskIds.includes(task.id!));
  }
}

export const storage = new MemStorage();
