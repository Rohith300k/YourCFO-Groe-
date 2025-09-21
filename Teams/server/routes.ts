import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { authenticate, requireAdmin, requireTeamLead, requireEmployee, requireAdminOrSelf } from "./middleware/auth";
import { 
  insertEmployeeSchema,
  insertTaskSchema,
  insertTimeEntrySchema,
  updateTimeEntrySchema,
  insertUserSchema,
  insertFavoriteSchema,
  insertTodoSchema,
  insertDepartmentSchema
} from "@shared/schema";
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import rateLimit from 'express-rate-limit';
import { KRAMetricsCalculator } from './services/reports/metrics';
import { KRAReportGenerator } from './services/reports/kraReportGenerator';
import { PivotAnalysisReportGenerator } from './services/reports/pivotAnalysisReportGenerator';
import { ObjectStorageService } from './objectStorage';
import multer from 'multer';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

export async function registerRoutes(app: Express): Promise<Server> {
  // Create auth-specific rate limiter 
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // Limit to 10 login attempts per IP
    message: { error: 'Too many login attempts, please try again later' }
  });

  // Secure user authentication (with brute force protection)
  app.post('/api/auth/login', authLimiter, async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
      }
      
      // Authenticate using the User model (not Employee)
      const user = await storage.authenticateUser(username, password);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      // Regenerate session ID for security (prevent session fixation)
      req.session.regenerate((err) => {
        if (err) {
          return res.status(500).json({ error: 'Session error' });
        }
        
        // CREATE SESSION with USER ID (not employee ID)
        req.session.userId = user.id;
        req.session.userRole = user.role;
        
        // Save session
        req.session.save((err) => {
          if (err) {
            return res.status(500).json({ error: 'Session save error' });
          }
          
          // Return minimal user data (don't expose sensitive info)
          res.json({
            id: user.id,
            username: user.username,
            fullName: user.fullName,
            role: user.role,
            email: user.email
          });
        });
      });
    } catch (error) {
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // Secure logout endpoint
  app.post('/api/auth/logout', (req, res) => {
    try {
      req.session.destroy((err) => {
        if (err) {
          return res.status(500).json({ error: 'Logout failed' });
        }
        res.clearCookie('connect.sid'); // Clear the session cookie
        res.json({ message: 'Logged out successfully' });
      });
    } catch (error) {
      res.status(500).json({ error: 'Logout failed' });
    }
  });

  // Get current user session info
  app.get('/api/auth/me', authenticate, (req, res) => {
    try {
      // Handle both admin user sessions and employee sessions
      if (req.user) {
        // Admin user session
        res.json({
          id: req.user.id,
          username: req.user.username,
          fullName: req.user.fullName,
          role: req.user.role,
          email: req.user.email
        });
      } else if (req.employee) {
        // Employee session
        res.json({
          id: req.employee.id,
          name: req.employee.name,
          phoneNumber: req.employee.phoneNumber,
          department: req.employee.department,
          designation: req.employee.designation,
          role: 'employee',
          type: 'employee'
        });
      } else {
        return res.status(401).json({ error: 'No valid session found' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to get user info' });
    }
  });

  // Employee lookup (Protected - admin only to prevent PII exposure)
  app.post('/api/employees/lookup', authenticate, requireAdmin, authLimiter, async (req, res) => {
    try {
      const { phoneNumber } = req.body;
      if (!phoneNumber) {
        return res.status(400).json({ error: 'Phone number is required' });
      }
      
      const employee = await storage.getEmployeeByPhone(phoneNumber);
      if (!employee || !employee.isActive) {
        return res.status(404).json({ error: 'Employee not found or inactive' });
      }
      
      // Return employee info (admin only access)
      res.json({
        message: 'Employee found',
        employee: {
          id: employee.id,
          name: employee.name,
          phoneNumber: employee.phoneNumber,
          department: employee.department,
          designation: employee.designation,
          isActive: employee.isActive
        }
      });
    } catch (error) {
      res.status(500).json({ error: 'Lookup failed' });
    }
  });

  // Employee CRUD operations (Protected - admin only for full employee list)  
  app.get('/api/admin/employees', authenticate, requireAdmin, async (req, res) => {
    try {
      const employees = await storage.getAllEmployees();
      res.json(employees);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch employees' });
    }
  });

  // Employee-accessible route for team data (for MainApp)
  app.get('/api/employees', authenticate, async (req, res) => {
    try {
      const employees = await storage.getAllEmployees();
      // Return all employees for team progress functionality
      res.json(employees);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch employees' });
    }
  });

  // EMPLOYEE SESSION INFO ENDPOINT - Must come BEFORE /api/employees/:id
  app.get('/api/employees/me', authenticate, (req, res) => {
    try {
      if (!req.employee) {
        return res.status(403).json({ error: 'Employee session required' });
      }
      
      res.json({
        id: req.employee.id,
        name: req.employee.name,
        department: req.employee.department,
        phoneNumber: req.employee.phoneNumber // Safe to return to employee themselves
      });
    } catch (error) {
      console.error('Employee session info error:', error);
      res.status(500).json({ error: 'Failed to get employee info' });
    }
  });
  
  app.get('/api/employees/:id', authenticate, async (req, res) => {
    try {
      const employee = await storage.getEmployee(req.params.id);
      if (!employee) {
        return res.status(404).json({ error: 'Employee not found' });
      }
      
      // Only admins or the employee themselves can view detailed employee info  
      if (req.user?.role !== 'admin' && (!req.employee || req.employee.id !== req.params.id)) {
        return res.status(403).json({ error: 'Access denied: can only view your own profile' });
      }
      
      // Redact sensitive fields for non-admin users viewing their own profile
      if (req.user?.role !== 'admin') {
        const { phoneNumber, ...safeEmployeeData } = employee;
        res.json(safeEmployeeData);
      } else {
        res.json(employee);
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch employee' });
    }
  });

  app.post('/api/employees', authenticate, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertEmployeeSchema.parse(req.body);
      const employee = await storage.createEmployee(validatedData);
      res.status(201).json(employee);
    } catch (error) {
      res.status(400).json({ error: 'Invalid employee data', details: error });
    }
  });

  app.put('/api/employees/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertEmployeeSchema.partial().parse(req.body);
      const employee = await storage.updateEmployee(req.params.id, validatedData);
      res.json(employee);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update employee' });
    }
  });

  // Task CRUD operations (Protected with proper authorization)
  app.get('/api/tasks', authenticate, async (req, res) => {
    try {
      const { employeeId } = req.query;
      
      // Admins can access all tasks or filter by employee
      const isAdmin = (req.user?.role === 'admin');
      
      if (isAdmin) {
        // For admins, we need to determine who is requesting to filter hidden tasks
        const requestingEmployeeId = req.user?.id || req.employee?.id;
        if (!requestingEmployeeId) {
          return res.status(400).json({ error: 'Unable to determine requesting user' });
        }
        
        if (employeeId) {
          const tasks = await storage.getTasksByEmployeeWithTodosFiltered(employeeId as string, requestingEmployeeId);
          res.json(tasks);
        } else {
          const tasks = await storage.getAllTasksWithTodosFiltered(requestingEmployeeId);
          res.json(tasks);
        }
        return;
      }
      
      // Employees can only access their own tasks
      if (req.employee) {
        // If employeeId specified, verify it matches the authenticated employee
        if (employeeId && employeeId !== req.employee.id) {
          return res.status(403).json({ error: 'Access denied: can only view your own tasks' });
        }
        const tasks = await storage.getTasksByEmployeeWithTodosFiltered(req.employee.id, req.employee.id);
        res.json(tasks);
        return;
      }
      
      return res.status(403).json({ error: 'Access denied: admin or employee authentication required' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch tasks' });
    }
  });

  app.post('/api/tasks', authenticate, async (req, res) => {
    try {
      const validatedData = insertTaskSchema.parse(req.body);
      
      // Admins can create tasks for any employee
      const isAdmin = (req.user?.role === 'admin');
      
      if (isAdmin) {
        const task = await storage.createTask(validatedData);
        res.status(201).json(task);
        return;
      }
      
      // Employees can only create tasks for themselves
      if (req.employee) {
        // Verify employee is not trying to create tasks for someone else
        if (validatedData.employeeId && validatedData.employeeId !== req.employee.id) {
          return res.status(403).json({ error: 'Access denied: can only create tasks for yourself' });
        }
        
        // Set employeeId to authenticated employee
        validatedData.employeeId = req.employee.id;
        
        const task = await storage.createTask(validatedData);
        res.status(201).json(task);
        return;
      }
      
      return res.status(403).json({ error: 'Access denied: admin or employee authentication required' });
    } catch (error) {
      res.status(400).json({ error: 'Invalid task data', details: error });
    }
  });

  app.put('/api/tasks/:id', authenticate, async (req, res) => {
    try {
      const validatedData = insertTaskSchema.partial().parse(req.body);
      
      // Check if task exists
      const existingTask = await storage.getTask(req.params.id);
      if (!existingTask) {
        return res.status(404).json({ error: 'Task not found' });
      }
      
      // Admins can update any task
      const isAdmin = (req.user?.role === 'admin');
      
      if (isAdmin) {
        const task = await storage.updateTask(req.params.id, validatedData);
        res.json(task);
        return;
      }
      
      // Employees can only update their own tasks
      if (req.employee) {
        // Check task ownership
        if (existingTask.employeeId !== req.employee.id) {
          return res.status(403).json({ error: 'Access denied: can only update your own tasks' });
        }
        
        // Prevent changing task ownership
        if (validatedData.employeeId && validatedData.employeeId !== req.employee.id) {
          return res.status(403).json({ error: 'Access denied: cannot change task ownership' });
        }
        
        const task = await storage.updateTask(req.params.id, validatedData);
        res.json(task);
        return;
      }
      
      return res.status(403).json({ error: 'Access denied: admin or employee authentication required' });
    } catch (error) {
      res.status(400).json({ error: 'Failed to update task' });
    }
  });

  // Hidden tasks endpoint - get tasks that user has hidden
  app.get('/api/tasks/hidden', authenticate, async (req, res) => {
    try {
      // Only employees can access their own hidden tasks
      if (req.employee?.id) {
        const hiddenTasks = await storage.getHiddenTasksForEmployee(req.employee.id);
        res.json(hiddenTasks);
        return;
      }
      
      return res.status(403).json({ error: 'Access denied: employee authentication required' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch hidden tasks' });
    }
  });

  // Task hide/unhide operations (Protected with proper authorization)
  app.post('/api/tasks/:id/hide', authenticate, async (req, res) => {
    try {
      const taskId = req.params.id;
      
      // Verify task exists and user has access
      const task = await storage.getTask(taskId);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      
      // Only task owner or admin can hide task
      if (req.user?.role !== 'admin' && (!req.employee || task.employeeId !== req.employee.id)) {
        return res.status(403).json({ error: 'Access denied: can only hide your own tasks' });
      }
      
      const employeeId = req.employee?.id || req.user?.id;
      if (!employeeId) {
        return res.status(400).json({ error: 'Employee ID required' });
      }
      
      const success = await storage.hideTaskForEmployee(employeeId, taskId);
      if (success) {
        res.json({ message: 'Task hidden successfully' });
      } else {
        res.status(500).json({ error: 'Failed to hide task' });
      }
    } catch (error) {
      console.error('Hide task error:', error);
      res.status(500).json({ error: 'Failed to hide task' });
    }
  });

  app.post('/api/tasks/:id/unhide', authenticate, async (req, res) => {
    try {
      const taskId = req.params.id;
      
      // Verify task exists and user has access
      const task = await storage.getTask(taskId);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      
      // Only task owner or admin can unhide task
      if (req.user?.role !== 'admin' && (!req.employee || task.employeeId !== req.employee.id)) {
        return res.status(403).json({ error: 'Access denied: can only unhide your own tasks' });
      }
      
      const employeeId = req.employee?.id || req.user?.id;
      if (!employeeId) {
        return res.status(400).json({ error: 'Employee ID required' });
      }
      
      const success = await storage.unhideTaskForEmployee(employeeId, taskId);
      if (success) {
        res.json({ message: 'Task unhidden successfully' });
      } else {
        res.status(500).json({ error: 'Failed to unhide task' });
      }
    } catch (error) {
      console.error('Unhide task error:', error);
      res.status(500).json({ error: 'Failed to unhide task' });
    }
  });

  // Time entry CRUD operations (Protected with proper authorization)
  app.get('/api/time-entries', authenticate, async (req, res) => {
    try {
      const { employeeId, date } = req.query;
      
      // Admins can access all time entries or filter by employee
      if (req.user?.role === 'admin') {
        if (employeeId) {
          const timeEntries = await storage.getTimeEntriesByEmployeeWithTaskTodo(employeeId as string, date as string);
          res.json(timeEntries);
        } else {
          const timeEntries = await storage.getAllTimeEntriesWithTaskTodo();
          res.json(timeEntries);
        }
        return;
      }
      
      // Employees can only access their own time entries
      if (req.employee) {
        // If employeeId specified, verify it matches the authenticated employee
        if (employeeId && employeeId !== req.employee.id) {
          return res.status(403).json({ error: 'Access denied: can only view your own time entries' });
        }
        const timeEntries = await storage.getTimeEntriesByEmployeeWithTaskTodo(req.employee.id, date as string);
        res.json(timeEntries);
        return;
      }
      
      return res.status(403).json({ error: 'Access denied: admin or employee authentication required' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch time entries' });
    }
  });

  app.get('/api/time-entries/all', authenticate, requireAdmin, async (req, res) => {
    try {
      const timeEntries = await storage.getAllTimeEntriesWithTaskTodo();
      res.json(timeEntries);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch all time entries' });
    }
  });

  app.post('/api/time-entries', authenticate, async (req, res) => {
    try {
      const validatedData = insertTimeEntrySchema.parse(req.body);
      
      // Helper function to extract group from description - SAME LOGIC AS METRICS
      const extractGroupFromDescription = (description: string): { group: string; subgroup: string } => {
        if (!description) return { group: 'Annexures and other MIS', subgroup: 'Time Tracking' };
        
        const desc = description.toLowerCase();
        
        // Kgen Financials (MUST be checked BEFORE broader rules)
        if (desc.includes('kgen') || (desc.includes('financial') && desc.includes('kgen'))) {
          return { group: 'Kgen Financials', subgroup: 'Financial Analysis' };
        }
        
        // Monthly MIS (specific MIS work only)  
        if (desc.includes('monthly mis') || 
            (desc.includes('mis') && (desc.includes('monthly') || desc.includes('prepare') || desc.includes('bs') || desc.includes('p&l'))) ||
            (desc.includes('control') && desc.includes('sheet') && desc.includes('mis')) ||
            (desc.includes('prepare') && desc.includes('mis'))) {
          return { group: 'Monthly MIS', subgroup: 'MIS Reports' };
        }
        
        // Financial FDD 
        if ((desc.includes('meet') && desc.includes('fdd') && desc.includes('report')) ||
            (desc.includes('provide') && desc.includes('document') && desc.includes('fdd'))) {
          return { group: 'Financial FDD', subgroup: 'FDD Operations' };
        }
        
        // BD Sheet accounting 
        if (desc.includes('bd sheet') && desc.includes('account') && desc.includes('tally')) {
          return { group: 'BD Sheet accounting', subgroup: 'Balance Sheet' };
        }
        
        // Financial FDD (broader pattern)
        if (desc.includes('control') || desc.includes('format') || desc.includes('fdd') || desc.includes('sheet')) {
          return { group: 'Financial FDD', subgroup: 'Control & Formats' };
        }
        
        // Wallet Accounting 
        if (desc.includes('wallet accounting') || (desc.includes('wallet') && desc.includes('account'))) {
          return { group: 'Wallet Accounting', subgroup: 'Digital Accounting' };
        }
        
        // Treasury Accounting 
        if (desc.includes('treasury') || desc.includes('cash') || desc.includes('fund')) {
          return { group: 'Treasury Accounting', subgroup: 'Cash Management' };
        }
        
        // Book Closure
        if (desc.includes('book closure') || (desc.includes('book') && desc.includes('closure'))) {
          return { group: 'Book Closure', subgroup: 'Period Closing' };
        }
        
        // Default fallback
        return { group: 'Annexures and other MIS', subgroup: 'Time Tracking' };
      };
      
      let employeeId: string;
      let department: string;
      
      // Determine employee and department
      if (req.user?.role === 'admin') {
        // Admins can create time entries for any employee
        if (!validatedData.employeeId) {
          return res.status(400).json({ error: 'Admin must specify employeeId' });
        }
        employeeId = validatedData.employeeId;
        // Get employee to determine department
        const employee = await storage.getEmployee(employeeId);
        department = employee?.department || 'General';
      } else if (req.employee) {
        // Employees can only create time entries for themselves
        if (validatedData.employeeId && validatedData.employeeId !== req.employee.id) {
          return res.status(403).json({ error: 'Access denied: can only create time entries for yourself' });
        }
        employeeId = req.employee.id;
        department = req.employee.department || 'General';
        validatedData.employeeId = employeeId;
      } else {
        return res.status(403).json({ error: 'Access denied: admin or employee authentication required' });
      }
      
      // If no taskId provided but description exists, try to create/find a todo
      if (!validatedData.taskId && validatedData.description) {
        try {
          // Extract group and subgroup from description
          const { group, subgroup } = extractGroupFromDescription(validatedData.description);
          
          // Check if a todo with this name already exists for this department
          let existingTodo = null;
          try {
            const allTodos = await storage.getAllTodos();
            existingTodo = allTodos.find((todo: any) => 
              todo.name === validatedData.description && 
              todo.department === department
            );
          } catch (error) {
            console.warn('Error fetching todos:', error);
          }
          
          if (!existingTodo) {
            // Create a new todo for this description
            const todoData = {
              name: validatedData.description,
              department: department,
              group: group,
              subgroup: subgroup,
              estimatedHours: null as number | null
            };
            
            try {
              const newTodo = await storage.createTodo(todoData);
              validatedData.todoId = newTodo.id;
              console.log(`Created new todo: ${newTodo.name} (${newTodo.id}) for department: ${department}`);
            } catch (error) {
              console.warn('Failed to create todo:', error);
              // Continue without todo if creation fails
            }
          } else {
            validatedData.todoId = existingTodo.id;
            console.log(`Found existing todo: ${existingTodo.name} (${existingTodo.id})`);
          }
        } catch (error) {
          console.warn('Error handling todo creation:', error);
          // Continue without todo if there's an error
        }
      }
      
      const timeEntry = await storage.createTimeEntry(validatedData);
      res.status(201).json(timeEntry);
    } catch (error) {
      console.error('Time entry creation error:', error);
      res.status(400).json({ error: 'Invalid time entry data', details: error });
    }
  });

  app.patch('/api/time-entries/:id', authenticate, async (req, res) => {
    try {
      const validatedData = updateTimeEntrySchema.parse(req.body);
      const timeEntry = await storage.updateTimeEntry(req.params.id, validatedData);
      res.json(timeEntry);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update time entry' });
    }
  });

  app.delete('/api/time-entries/:id', authenticate, async (req, res) => {
    try {
      const deleted = await storage.deleteTimeEntry(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Time entry not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: 'Failed to delete time entry' });
    }
  });

  // Excel export endpoint (Protected - employees can export their own data, admins can export all)
  app.get('/api/time-entries/export', authenticate, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      // Get data based on user permissions
      let timeEntries, employees;
      
      if (req.user?.role === 'admin') {
        // Admin can export all data
        timeEntries = await storage.getAllTimeEntries();
        employees = await storage.getAllEmployees();
      } else if (req.employee) {
        // Regular employee can only export their own data
        timeEntries = (await storage.getAllTimeEntries()).filter(entry => entry.employeeId === req.employee!.id);
        employees = [req.employee]; // Only include the current employee
      } else {
        return res.status(403).json({ error: 'Access denied' });
      }
      
      // Create employee lookup
      const employeeMap = new Map(employees.map(emp => [emp.id, emp]));
      
      // Filter entries by date range if provided
      let filteredEntries = timeEntries;
      if (startDate && endDate) {
        const start = new Date(startDate as string);
        const end = new Date(endDate as string);
        filteredEntries = timeEntries.filter(entry => {
          const entryDate = new Date(entry.date);
          return entryDate >= start && entryDate <= end;
        });
      }
      
      // Transform data for Excel
      const excelData = filteredEntries.map(entry => ({
        Date: format(new Date(entry.date), 'yyyy-MM-dd'),
        Employee: employeeMap.get(entry.employeeId!)?.name || 'Unknown',
        Hours: entry.hours,
        Description: entry.description || '',
        'Created At': format(new Date(entry.createdAt!), 'yyyy-MM-dd HH:mm:ss')
      }));
      
      // Create workbook with professional styling
      const wb = XLSX.utils.book_new();
      
      // Create worksheet data with headers
      const wsData: any[][] = [];
      
      // Add headers
      wsData.push(['Date', 'Employee', 'Hours', 'Description', 'Created At']);
      
      // Add data rows
      excelData.forEach(row => {
        wsData.push([row.Date, row.Employee, row.Hours, row.Description, row['Created At']]);
      });
      
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      
      // Apply professional styling
      const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:E1');
      
      // Set column widths
      ws['!cols'] = [
        { wch: 12 }, // Date
        { wch: 20 }, // Employee
        { wch: 8 },  // Hours
        { wch: 40 }, // Description
        { wch: 18 }  // Created At
      ];
      
      // Style headers (row 1)
      for (let col = range.s.c; col <= range.e.c; col++) {
        const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
        if (ws[cellAddress]) {
          ws[cellAddress].s = {
            font: { bold: true, color: { rgb: "FFFFFF" } },
            fill: { fgColor: { rgb: "4F81BD" } },
            alignment: { horizontal: "center", vertical: "center" },
            border: {
              top: { style: "thin", color: { rgb: "000000" } },
              bottom: { style: "thin", color: { rgb: "000000" } },
              left: { style: "thin", color: { rgb: "000000" } },
              right: { style: "thin", color: { rgb: "000000" } }
            }
          };
        }
      }
      
      // Style data rows with alternating colors
      for (let row = 1; row <= range.e.r; row++) {
        const isEvenRow = row % 2 === 0;
        const fillColor = isEvenRow ? "F2F2F2" : "FFFFFF";
        
        for (let col = range.s.c; col <= range.e.c; col++) {
          const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
          if (ws[cellAddress]) {
            ws[cellAddress].s = {
              fill: { fgColor: { rgb: fillColor } },
              alignment: { horizontal: col === 2 ? "right" : "left", vertical: "center" }, // Right align hours
              border: {
                top: { style: "thin", color: { rgb: "D0D0D0" } },
                bottom: { style: "thin", color: { rgb: "D0D0D0" } },
                left: { style: "thin", color: { rgb: "D0D0D0" } },
                right: { style: "thin", color: { rgb: "D0D0D0" } }
              }
            };
          }
        }
      }
      
      XLSX.utils.book_append_sheet(wb, ws, 'Time Entries');
      
      // Generate buffer
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      
      // Set headers for file download
      const filename = `TimeTracking_${startDate || 'all'}_to_${endDate || 'all'}.xlsx`;
      res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Length', buffer.length.toString());
      res.setHeader('X-No-Compression', '1');
      
      res.end(buffer);
    } catch (error) {
      res.status(500).json({ error: 'Failed to export data' });
    }
  });

  // Team Hours by Activity export endpoint (Protected - requires authentication)
  app.get('/api/department/hours-by-activity/export', authenticate, async (req, res) => {
    try {
      const { start, end, memberId, department } = req.query;
      
      // Validate query parameters
      if (!start || !end) {
        return res.status(400).json({ error: 'Start and end dates are required' });
      }

      // Convert date strings to proper date objects for filtering
      const startDate = new Date(start + '-01'); // Convert YYYY-MM to first day of month
      const endDate = new Date(end + '-01');
      endDate.setMonth(endDate.getMonth() + 1, 0); // Last day of end month

      // Determine access level and get data
      let employees, timeEntries, tasks;
      
      if (req.user?.role === 'admin') {
        // Admin can access any department or all departments
        employees = await storage.getAllEmployees();
        timeEntries = await storage.getAllTimeEntries();  
        tasks = await storage.getAllTasks();
        
        // Filter by specific department if requested
        if (department) {
          employees = employees.filter(emp => emp.department === department);
        }
      } else if (req.employee) {
        // Regular employee - restrict to their department only
        const employeeDept = req.employee.department;
        const allEmployees = await storage.getAllEmployees();
        const allTimeEntries = await storage.getAllTimeEntries();
        const allTasks = await storage.getAllTasks();
        
        // Filter by department
        employees = allEmployees.filter(emp => emp.department === employeeDept);
        const departmentEmployeeIds = employees.map(emp => emp.id);
        timeEntries = allTimeEntries.filter(entry => departmentEmployeeIds.includes(entry.employeeId));
        tasks = allTasks.filter(task => departmentEmployeeIds.includes(task.employeeId));
      } else {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Create employee and task lookup maps
      const employeeMap = new Map(employees.map(emp => [emp.id, emp]));
      const taskMap = new Map(tasks.map(task => [task.id, task]));

      // Filter by date range and member
      let filteredTimeEntries = timeEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate >= startDate && entryDate <= endDate;
      });

      if (memberId && memberId !== 'all') {
        filteredTimeEntries = filteredTimeEntries.filter(entry => entry.employeeId === memberId);
      }

      // Group and aggregate data hierarchically: Group → Subgroup → Employee
      const hierarchicalData: Record<string, Record<string, Record<string, { hours: number; entries: number }>>> = {};
      let totalHours = 0;

      filteredTimeEntries.forEach(entry => {
        const employee = employeeMap.get(entry.employeeId);
        if (!employee) return;

        totalHours += entry.hours;

        // Find associated task for group info - same logic as frontend
        let relatedTask = taskMap.get(entry.taskId!);
        
        // If no task found by taskId, try to match by description/title
        if (!relatedTask && entry.description) {
          relatedTask = Array.from(taskMap.values()).find(task => 
            task.title?.toLowerCase() === entry.description?.toLowerCase()
          );
        }
        
        const group = relatedTask?.taskGroup || 'Unassigned Time Entries';
        const subgroup = relatedTask?.subGroup || 'Direct Activities';
        const employeeName = employee.name;

        // Initialize nested structure
        if (!hierarchicalData[group]) {
          hierarchicalData[group] = {};
        }
        if (!hierarchicalData[group][subgroup]) {
          hierarchicalData[group][subgroup] = {};
        }
        if (!hierarchicalData[group][subgroup][employeeName]) {
          hierarchicalData[group][subgroup][employeeName] = { hours: 0, entries: 0 };
        }

        // Aggregate hours and entries
        hierarchicalData[group][subgroup][employeeName].hours += entry.hours;
        hierarchicalData[group][subgroup][employeeName].entries += 1;
      });

      // Convert hierarchical data to flat Excel format
      const excelData: Array<{
        Group: string;
        Subgroup: string;
        'Employee Name': string;
        Hours: number;
        'Hours (Decimal)': number;
        Entries: number;
        '% of Subgroup': string;
        '% of Total': string;
      }> = [];

      // Calculate subgroup totals first for percentage calculations
      const subgroupTotals: Record<string, Record<string, number>> = {};
      Object.entries(hierarchicalData).forEach(([group, subgroups]) => {
        subgroupTotals[group] = {};
        Object.entries(subgroups).forEach(([subgroup, employees]) => {
          subgroupTotals[group][subgroup] = Object.values(employees).reduce((sum, emp) => sum + emp.hours, 0);
        });
      });

      // Build Excel data with calculations
      Object.entries(hierarchicalData).forEach(([group, subgroups]) => {
        Object.entries(subgroups).forEach(([subgroup, employees]) => {
          const subgroupTotal = subgroupTotals[group][subgroup];
          
          // Sort employees by hours descending
          const sortedEmployees = Object.entries(employees).sort(([, a], [, b]) => b.hours - a.hours);
          
          sortedEmployees.forEach(([employeeName, data]) => {
            const percentOfSubgroup = subgroupTotal > 0 ? (data.hours / subgroupTotal * 100) : 0;
            const percentOfTotal = totalHours > 0 ? (data.hours / totalHours * 100) : 0;
            
            excelData.push({
              Group: group,
              Subgroup: subgroup,
              'Employee Name': employeeName,
              Hours: Math.round(data.hours * 10) / 10, // Round to 1 decimal place
              'Hours (Decimal)': data.hours,
              Entries: data.entries,
              '% of Subgroup': `${percentOfSubgroup.toFixed(1)}%`,
              '% of Total': `${percentOfTotal.toFixed(1)}%`
            });
          });
        });
      });

      // Sort by Group, Subgroup, then Hours descending
      excelData.sort((a, b) => {
        if (a.Group !== b.Group) return a.Group.localeCompare(b.Group);
        if (a.Subgroup !== b.Subgroup) return a.Subgroup.localeCompare(b.Subgroup);
        return b.Hours - a.Hours;
      });

      // Create workbook with header information
      const wb = XLSX.utils.book_new();
      
      // Create header data
      const headerData = [
        [`Hours by Activity Export - ${department || (req.employee?.department) || 'All Departments'}`],
        [`Date Range: ${format(startDate, 'MMM yyyy')} to ${format(endDate, 'MMM yyyy')}`],
        [`Member Filter: ${memberId === 'all' ? 'All Team Members' : (employeeMap.get(memberId as string)?.name || 'Unknown Member')}`],
        [`Export Date: ${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}`],
        [`Total Hours: ${totalHours.toFixed(1)}h across ${excelData.length} entries`],
        [], // Empty row
        // Column headers
        ['Group', 'Subgroup', 'Employee Name', 'Hours', 'Entries', '% of Subgroup', '% of Total']
      ];

      // Append data rows
      excelData.forEach(row => {
        headerData.push([
          row.Group,
          row.Subgroup,
          row['Employee Name'],
          row.Hours.toString(),
          row.Entries.toString(),
          row['% of Subgroup'],
          row['% of Total']
        ]);
      });

      const ws = XLSX.utils.aoa_to_sheet(headerData);
      
      // Set column widths for better readability
      ws['!cols'] = [
        { wch: 20 }, // Group
        { wch: 18 }, // Subgroup  
        { wch: 20 }, // Employee Name
        { wch: 10 }, // Hours
        { wch: 8 },  // Entries
        { wch: 15 }, // % of Subgroup
        { wch: 12 }  // % of Total
      ];
      
      // Apply professional styling
      const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:G1');
      
      // Style header information rows (1-5)
      for (let row = 0; row < 5; row++) {
        const cellAddress = XLSX.utils.encode_cell({ r: row, c: 0 });
        if (ws[cellAddress]) {
          ws[cellAddress].s = {
            font: { bold: true, color: { rgb: "4F81BD" } },
            fill: { fgColor: { rgb: "F0F4F8" } },
            alignment: { horizontal: "left", vertical: "center" }
          };
        }
      }
      
      // Style column headers (row 6)
      const headerRowIndex = 6;
      for (let col = 0; col < 7; col++) {
        const cellAddress = XLSX.utils.encode_cell({ r: headerRowIndex, c: col });
        if (ws[cellAddress]) {
          ws[cellAddress].s = {
            font: { bold: true, color: { rgb: "FFFFFF" } },
            fill: { fgColor: { rgb: "4F81BD" } },
            alignment: { horizontal: "center", vertical: "center" },
            border: {
              top: { style: "thin", color: { rgb: "000000" } },
              bottom: { style: "thin", color: { rgb: "000000" } },
              left: { style: "thin", color: { rgb: "000000" } },
              right: { style: "thin", color: { rgb: "000000" } }
            }
          };
        }
      }
      
      // Style data rows with alternating colors (starting from row 7)
      for (let row = headerRowIndex + 1; row <= range.e.r; row++) {
        const isEvenRow = (row - headerRowIndex) % 2 === 0;
        const fillColor = isEvenRow ? "F2F2F2" : "FFFFFF";
        
        for (let col = 0; col < 7; col++) {
          const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
          if (ws[cellAddress]) {
            // Right align numeric columns (Hours, Entries, percentages)
            const isNumericCol = col === 3 || col === 4 || col === 5 || col === 6;
            ws[cellAddress].s = {
              fill: { fgColor: { rgb: fillColor } },
              alignment: { horizontal: isNumericCol ? "right" : "left", vertical: "center" },
              border: {
                top: { style: "thin", color: { rgb: "D0D0D0" } },
                bottom: { style: "thin", color: { rgb: "D0D0D0" } },
                left: { style: "thin", color: { rgb: "D0D0D0" } },
                right: { style: "thin", color: { rgb: "D0D0D0" } }
              }
            };
          }
        }
      }

      XLSX.utils.book_append_sheet(wb, ws, 'Hours by Activity');
      
      // Generate buffer
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      
      // Set headers for file download with cache control
      const deptCode = (department as string) || req.employee?.department || 'All';
      const startStr = (start as string).replace(/-/g, '');
      const endStr = (end as string).replace(/-/g, '');
      const filename = `HoursByActivity_${deptCode.replace(/\s+/g, '')}_${startStr}-${endStr}.xlsx`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.setHeader('Content-Length', buffer.length.toString());
      res.setHeader('X-No-Compression', '1');
      
      res.end(buffer);
    } catch (error) {
      console.error('Hours by activity export error:', error);
      res.status(500).json({ error: 'Failed to export hours by activity data' });
    }
  });


  // Simple XLSX Test endpoint - for debugging Excel generation
  app.get('/api/test/xlsx', authenticate, async (req, res) => {
    try {
      console.log('=== XLSX TEST: Creating simple Excel file ===');
      
      // Create minimal test data
      const testData = [
        { 'Group': 'Test Group 1', 'Subgroup': 'Employee A', 'Todo Title': 'Task 1 (2.5 hours)' },
        { 'Group': 'Test Group 1', 'Subgroup': 'Employee B', 'Todo Title': 'Task 2 (3.0 hours)' },
        { 'Group': 'Test Group 2', 'Subgroup': 'Employee A', 'Todo Title': 'Task 3 (1.5 hours)' }
      ];
      
      console.log('DEBUG: Test data created:', testData.length, 'entries');
      
      // Create workbook
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(testData);
      
      // Set column widths
      ws['!cols'] = [
        { wch: 20 }, // Group
        { wch: 25 }, // Subgroup  
        { wch: 50 }  // Todo Title
      ];
      
      XLSX.utils.book_append_sheet(wb, ws, 'Test Data');
      
      console.log('DEBUG: Creating buffer...');
      
      // Generate buffer
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      
      console.log('DEBUG: Buffer created, size:', buffer.length, 'bytes');
      console.log('DEBUG: Buffer type:', typeof buffer);
      console.log('DEBUG: Buffer is Buffer?', Buffer.isBuffer(buffer));
      
      // Set headers
      const filename = 'xlsx-test.xlsx';
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      
      console.log('DEBUG: Sending test buffer...');
      res.send(buffer);
      
    } catch (error) {
      console.error('XLSX Test error:', error);
      res.status(500).json({ error: `XLSX test failed: ${error instanceof Error ? error.message : String(error)}` });
    }
  });

  // Professional Pivot Time Analysis Export endpoint with KRA-style branding and individual KRA sheets
  app.get('/api/department/pivot-time-analysis', authenticate, async (req, res) => {
    try {
      const { startDate, endDate, department } = req.query;
      
      // Default to current month if no dates provided
      const now = new Date();
      const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const defaultEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      const start = startDate ? new Date(startDate as string) : defaultStart;
      const end = endDate ? new Date(endDate as string) : defaultEnd;

      // Determine access level and get data
      let employees, timeEntries, tasks;
      let departmentName = 'All Departments';
      
      if (req.user?.role === 'admin') {
        // Admin can access any department or all departments
        employees = await storage.getAllEmployees();
        timeEntries = await storage.getAllTimeEntries();  
        tasks = await storage.getAllTasks();
        
        // Filter by specific department if requested
        if (department) {
          employees = employees.filter(emp => emp.department === department);
          departmentName = department as string;
        }
      } else if (req.employee) {
        // Regular employee - restrict to their department only
        const employeeDept = req.employee.department;
        const allEmployees = await storage.getAllEmployees();
        const allTimeEntries = await storage.getAllTimeEntries();
        const allTasks = await storage.getAllTasks();
        
        // Filter by department
        employees = allEmployees.filter(emp => emp.department === employeeDept);
        const departmentEmployeeIds = employees.map(emp => emp.id);
        timeEntries = allTimeEntries.filter(entry => departmentEmployeeIds.includes(entry.employeeId));
        tasks = allTasks.filter(task => departmentEmployeeIds.includes(task.employeeId));
        departmentName = employeeDept;
      } else {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Filter time entries by date range and department employees
      const departmentEmployeeIds = employees.map(emp => emp.id);
      const filteredTimeEntries = timeEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        const isInDateRange = entryDate >= start && entryDate <= end;
        const isInDepartment = departmentEmployeeIds.includes(entry.employeeId);
        return isInDateRange && isInDepartment;
      });

      // Filter tasks by date range and department employees  
      const filteredTasks = tasks.filter(task => {
        const taskDate = task.createdAt ? new Date(task.createdAt) : null;
        const isInDateRange = taskDate && taskDate >= start && taskDate <= end;
        const isInDepartment = departmentEmployeeIds.includes(task.employeeId);
        return isInDateRange && isInDepartment;
      });

      // Create professional multi-sheet Excel report using PivotAnalysisReportGenerator
      const reportGenerator = new PivotAnalysisReportGenerator();
      const buffer = await reportGenerator.generateMultiSheetReport(
        employees,
        filteredTimeEntries,
        filteredTasks,
        departmentName,
        start,
        end,
        storage
      );
      
      // Set clean filename with professional naming
      const formattedStart = format(start, 'yyyy-MM-dd');
      const formattedEnd = format(end, 'yyyy-MM-dd');
      const filename = `ProfessionalPivotAnalysis_${departmentName.replace(/\s+/g, '_')}_${formattedStart}_to_${formattedEnd}.xlsx`;
      
      // Set headers for file download with cache control
      res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.setHeader('Content-Length', buffer.length.toString());
      res.setHeader('X-No-Compression', '1');
      
      res.end(buffer);
    } catch (error) {
      console.error('Professional pivot time analysis export error:', error);
      res.status(500).json({ error: 'Failed to export professional pivot time analysis' });
    }
  });

  // Bulk operations
  app.post('/api/tasks/bulk-upload', async (req, res) => {
    try {
      const { excelData, employeeId } = req.body;
      const tasks = [];
      const errors = [];
      
      // Debug logging to see what data we received
      console.log('Bulk upload received:', { 
        excelDataType: typeof excelData,
        excelDataLength: typeof excelData === 'string' ? excelData.length : excelData?.length,
        employeeId,
        isBase64String: typeof excelData === 'string'
      });
      
      let parsedData;
      
      // Handle Base64 encoded Excel data from frontend
      if (typeof excelData === 'string') {
        try {
          console.log('Starting Excel parsing...');
          
          // Convert Base64 to buffer
          const buffer = Buffer.from(excelData, 'base64');
          console.log('Buffer created, size:', buffer.length);
          
          // Parse Excel file using XLSX
          const workbook = XLSX.read(buffer, { type: 'buffer' });
          console.log('Workbook parsed. Sheet names:', workbook.SheetNames);
          
          if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
            return res.status(400).json({ 
              error: 'No worksheets found in Excel file', 
              errors: ['Excel file contains no data sheets'] 
            });
          }
          
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          console.log('Using sheet:', sheetName);
          
          // Convert sheet to JSON
          parsedData = XLSX.utils.sheet_to_json(worksheet);
          
          console.log('Parsed Excel data:', {
            rowCount: parsedData.length,
            firstRow: parsedData[0],
            columnNames: parsedData[0] ? Object.keys(parsedData[0]) : [],
            allRows: parsedData
          });
        } catch (parseError) {
          console.error('Excel parsing error:', parseError);
          return res.status(400).json({ 
            error: 'Failed to parse Excel file', 
            errors: [`Excel file format is invalid or corrupted: ${parseError instanceof Error ? parseError.message : String(parseError)}`] 
          });
        }
      } else if (Array.isArray(excelData)) {
        // Handle already parsed data (legacy support)
        parsedData = excelData;
      } else {
        return res.status(400).json({ 
          error: 'Invalid data format', 
          errors: ['Expected Excel file or array data'] 
        });
      }
      
      if (!parsedData || !Array.isArray(parsedData) || parsedData.length === 0) {
        return res.status(400).json({ error: 'No data found in Excel file', errors: ['Excel file appears to be empty or has no data rows'] });
      }
      
      for (let i = 0; i < parsedData.length; i++) {
        const row = parsedData[i];
        const rowNumber = i + 2; // Excel rows start at 2 (header is row 1)
        
        // Debug logging for each row
        console.log(`Processing row ${rowNumber}:`, row);
        
        // Map column names to expected fields
        const todoTitle = row['Todo Title'] || row.title || '';
        const group = row['Group'] || row.taskGroup || '';
        const subgroup = row['Subgroup'] || row.subGroup || '';
        
        console.log(`Mapped values - Title: "${todoTitle}", Group: "${group}", Subgroup: "${subgroup}"`);
        
        // Validate required fields
        if (!todoTitle.trim()) {
          errors.push(`Row ${rowNumber}: Todo Title is required. Available columns: ${Object.keys(row).join(', ')}`);
          continue;
        }
        if (!group.trim()) {
          errors.push(`Row ${rowNumber}: Group is required. Available columns: ${Object.keys(row).join(', ')}`);
          continue;
        }
        
        try {
          const task = await storage.createTask({
            employeeId,
            title: todoTitle.trim(),
            description: '',
            taskGroup: group.trim(),
            subGroup: subgroup.trim() || undefined,
            status: 'pending',
            priority: 'medium'
          });
          tasks.push(task);
          console.log(`Successfully created task: ${task.title}`);
        } catch (taskError) {
          console.error(`Failed to create task for row ${rowNumber}:`, taskError);
          errors.push(`Row ${rowNumber}: Failed to create task - ${taskError}`);
        }
      }
      
      console.log(`Bulk upload complete. Tasks created: ${tasks.length}, Errors: ${errors.length}`);
      
      if (errors.length > 0 && tasks.length === 0) {
        return res.status(400).json({ error: 'Bulk upload failed', errors });
      }
      
      res.json({ 
        success: true, 
        tasksCreated: tasks.length, 
        tasks,
        errors: errors.length > 0 ? errors : undefined
      });
    } catch (error) {
      console.error('Bulk upload error:', error);
      res.status(400).json({ error: 'Bulk upload failed', details: error instanceof Error ? error.message : String(error) });
    }
  });

  // Template download
  app.get('/api/tasks/template', (req, res) => {
    try {
      const templateData = [
        {
          'Group': 'Operations',
          'Subgroup': 'Onboarding',
          'Todo Title': 'Create VPN access'
        },
        {
          'Group': 'Operations', 
          'Subgroup': 'Equipment Setup',
          'Todo Title': 'Provision laptop'
        },
        {
          'Group': 'Sales',
          'Subgroup': '',
          'Todo Title': 'Follow up with ACME lead'
        },
        {
          'Group': 'Engineering',
          'Subgroup': 'Frontend',
          'Todo Title': 'Implement auth guard'
        },
        {
          'Group': 'Marketing',
          'Subgroup': 'Content',
          'Todo Title': 'Write product blog post'
        }
      ];
      
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(templateData);
      XLSX.utils.book_append_sheet(wb, ws, 'Todo Template');
      
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      
      res.setHeader('Content-Disposition', 'attachment; filename=TodoTemplate.xlsx');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Length', buffer.length.toString());
      res.setHeader('X-No-Compression', '1');
      
      res.end(buffer);
    } catch (error) {
      res.status(500).json({ error: 'Failed to generate template' });
    }
  });

  // Department competition endpoints
  app.get('/api/department/employees', authenticate, async (req, res) => {
    try {
      // Employees can only see colleagues in their department
      if (req.employee) {
        // Query directly from database to get latest data (bypassing memory cache)
        const { db } = await import("./db");
        const { employees: employeesTable } = await import("@shared/schema");
        
        const allEmployees = await db.select().from(employeesTable);
        const departmentEmployees = allEmployees.filter(emp => emp.department === req.employee?.department);
        res.json(departmentEmployees);
        return;
      }
      
      // Admins can see all employees
      if (req.user?.role === 'admin') {
        const employees = await storage.getAllEmployees();
        res.json(employees);
        return;
      }
      
      return res.status(403).json({ error: 'Access denied: authentication required' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch department employees' });
    }
  });

  app.get('/api/department/tasks', authenticate, async (req, res) => {
    try {
      // Employees can only see tasks from their department colleagues
      if (req.employee) {
        // Query directly from database to get latest data (bypassing memory cache)
        const { db } = await import("./db");
        const { employees: employeesTable, tasks: tasksTable, todos: todosTable } = await import("@shared/schema");
        const { eq } = await import("drizzle-orm");
        
        const allEmployees = await db.select().from(employeesTable);
        const departmentEmployees = allEmployees.filter(emp => emp.department === req.employee?.department);
        const departmentEmployeeIds = departmentEmployees.map(emp => emp.id);
        
        const allTasks = await db.select().from(tasksTable);
        const departmentTasks = allTasks.filter(task => departmentEmployeeIds.includes(task.employeeId));
        
        // Get all todos for task enrichment
        const allTodos = await db.select().from(todosTable);
        const todosMap = new Map(allTodos.map(todo => [todo.id, todo]));
        
        // Enrich tasks with todo information
        const enrichedTasks = departmentTasks.map(task => ({
          ...task,
          todo: task.todoId ? todosMap.get(task.todoId) : null
        }));
        
        res.json(enrichedTasks);
        return;
      }
      
      // Admins can see all tasks
      if (req.user?.role === 'admin') {
        const tasks = await storage.getAllTasksWithTodos();
        res.json(tasks);
        return;
      }
      
      return res.status(403).json({ error: 'Access denied: authentication required' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch department tasks' });
    }
  });

  app.get('/api/department/time-entries', authenticate, async (req, res) => {
    try {
      // Employees can only see time entries from their department colleagues
      if (req.employee) {
        // Query directly from database to get latest data (bypassing memory cache)
        const { db } = await import("./db");
        const { employees: employeesTable, timeEntries: timeEntriesTable } = await import("@shared/schema");
        
        const allEmployees = await db.select().from(employeesTable);
        const departmentEmployees = allEmployees.filter(emp => emp.department === req.employee?.department);
        const departmentEmployeeIds = departmentEmployees.map(emp => emp.id);
        
        const allTimeEntries = await db.select().from(timeEntriesTable);
        const departmentTimeEntries = allTimeEntries.filter(entry => departmentEmployeeIds.includes(entry.employeeId));
        res.json(departmentTimeEntries);
        return;
      }
      
      // Admins can see all time entries
      if (req.user?.role === 'admin') {
        const timeEntries = await storage.getAllTimeEntriesWithTaskTodo();
        res.json(timeEntries);
        return;
      }
      
      return res.status(403).json({ error: 'Access denied: authentication required' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch department time entries' });
    }
  });

  // Favorites endpoints
  app.get('/api/favorites', authenticate, async (req, res) => {
    try {
      // Favorites are employee-specific functionality
      if (!req.employee?.id) {
        return res.status(403).json({ error: 'Employee authentication required' });
      }
      
      const employeeId = req.employee.id;

      const favorites = await storage.getFavoritesByEmployee(employeeId);
      
      // Populate with task details and apply security filtering
      const favoritesWithTasks = await Promise.all(
        favorites.map(async (favorite) => {
          const task = await storage.getTask(favorite.taskId);
          
          // CRITICAL SECURITY CHECK: Filter out tasks that don't belong to employee
          // Also handle null tasks (deleted tasks)
          if (!task || task.employeeId !== employeeId) {
            return null; // Filter out unauthorized or deleted tasks
          }
          
          return {
            ...favorite,
            task
          };
        })
      );

      // Remove null entries (unauthorized/deleted tasks) from the response
      const validFavorites = favoritesWithTasks.filter(fav => fav !== null);

      res.json(validFavorites);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch favorites' });
    }
  });

  app.post('/api/favorites', authenticate, async (req, res) => {
    try {
      // Favorites are employee-specific functionality
      if (!req.employee?.id) {
        return res.status(403).json({ error: 'Employee authentication required' });
      }
      
      const employeeId = req.employee.id;

      // Validate request body using Zod schema
      let validatedData;
      try {
        validatedData = insertFavoriteSchema.parse({
          employeeId: employeeId,
          taskId: req.body.taskId
        });
      } catch (validationError) {
        return res.status(400).json({ error: 'Invalid request data', details: validationError });
      }

      // Check if task exists
      const task = await storage.getTask(validatedData.taskId);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }

      // CRITICAL SECURITY CHECK: Verify task ownership
      if (task.employeeId !== employeeId) {
        return res.status(403).json({ error: 'Access denied: can only favorite your own tasks' });
      }

      // Check if already favorited
      const isAlreadyFavorite = await storage.isFavorite(employeeId, validatedData.taskId);
      if (isAlreadyFavorite) {
        return res.status(409).json({ error: 'Task already in favorites' });
      }

      const favorite = await storage.addFavorite(validatedData);

      res.status(201).json(favorite);
    } catch (error) {
      res.status(500).json({ error: 'Failed to add favorite' });
    }
  });

  app.delete('/api/favorites/:taskId', authenticate, async (req, res) => {
    try {
      // Favorites are employee-specific functionality
      if (!req.employee?.id) {
        return res.status(403).json({ error: 'Employee authentication required' });
      }
      
      const employeeId = req.employee.id;

      const { taskId } = req.params;
      const removed = await storage.removeFavorite(employeeId, taskId);

      if (!removed) {
        return res.status(404).json({ error: 'Favorite not found' });
      }

      res.json({ message: 'Favorite removed successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to remove favorite' });
    }
  });

  // Reports and metrics
  // Enriched detailed reports endpoint - includes task and todo information in reports
  app.get('/api/reports/detailed', authenticate, async (req, res) => {
    try {
      const { employeeId, startDate, endDate } = req.query;
      
      // Admins can access all detailed reports or filter by employee
      if (req.user?.role === 'admin') {
        if (employeeId) {
          const dateRange = (startDate && endDate) ? {
            start: new Date(startDate as string),
            end: new Date(endDate as string)
          } : undefined;
          
          const detailedReports = await storage.getDailyReportsByEmployeeWithDetails(
            employeeId as string, 
            dateRange
          );
          res.json(detailedReports);
        } else {
          const detailedReports = await storage.getAllDailyReportsWithDetails();
          res.json(detailedReports);
        }
        return;
      }
      
      // Employees can only access their own detailed reports
      if (req.employee) {
        // If employeeId specified, verify it matches the authenticated employee
        if (employeeId && employeeId !== req.employee.id) {
          return res.status(403).json({ error: 'Access denied: can only view your own detailed reports' });
        }
        
        const dateRange = (startDate && endDate) ? {
          start: new Date(startDate as string),
          end: new Date(endDate as string)
        } : undefined;
        
        const detailedReports = await storage.getDailyReportsByEmployeeWithDetails(
          req.employee.id,
          dateRange
        );
        res.json(detailedReports);
        return;
      }
      
      return res.status(403).json({ error: 'Access denied: admin or employee authentication required' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch detailed reports' });
    }
  });

  // Monthly KRA Performance Report endpoint (Protected with proper authorization)
  app.get('/api/reports/kra-monthly', authenticate, async (req, res) => {
    try {
      const { employeeId, year, month } = req.query;
      
      // Validate required parameters
      if (!year || !month) {
        return res.status(400).json({ 
          error: 'Year and month are required parameters (e.g., ?year=2024&month=9)' 
        });
      }
      
      const reportYear = parseInt(year as string);
      const reportMonth = parseInt(month as string);
      
      if (reportYear < 2020 || reportYear > 2030 || reportMonth < 1 || reportMonth > 12) {
        return res.status(400).json({ 
          error: 'Invalid year or month. Year must be 2020-2030, month must be 1-12' 
        });
      }
      
      let targetEmployeeId: string;
      let targetEmployee;
      
      // Authorization logic
      if (req.user?.role === 'admin') {
        // Admins can generate reports for any employee
        if (!employeeId) {
          return res.status(400).json({ 
            error: 'Admin users must specify employeeId parameter' 
          });
        }
        targetEmployeeId = employeeId as string;
        targetEmployee = await storage.getEmployee(targetEmployeeId);
        
        if (!targetEmployee) {
          return res.status(404).json({ error: 'Employee not found' });
        }
      } else if (req.employee) {
        // Employees can only generate their own reports
        if (employeeId && employeeId !== req.employee.id) {
          return res.status(403).json({ 
            error: 'Access denied: can only generate your own KRA report' 
          });
        }
        targetEmployeeId = req.employee.id;
        targetEmployee = req.employee;
      } else {
        return res.status(403).json({ 
          error: 'Access denied: admin or employee authentication required' 
        });
      }
      
      // Fetch data for the specific employee and time period
      const timeEntries = await storage.getTimeEntriesByEmployee(targetEmployeeId);
      const tasks = await storage.getTasksByEmployee(targetEmployeeId);
      
      // Calculate metrics using the KRA metrics calculator
      const metrics = await KRAMetricsCalculator.calculateMonthlyMetrics(
        timeEntries,
        tasks, 
        targetEmployee,
        reportYear,
        reportMonth,
        storage
      );
      
      // Generate the professional Excel report
      const reportGenerator = new KRAReportGenerator();
      const reportBuffer = await reportGenerator.generateReport(
        targetEmployee,
        metrics,
        reportYear,
        reportMonth
      );
      
      // Set response headers for Excel file download
      const filename = `KRA_Report_${targetEmployee.name.replace(/\s+/g, '_')}_${reportYear}_${String(reportMonth).padStart(2, '0')}.xlsx`;
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', reportBuffer.length.toString());
      res.setHeader('Cache-Control', 'no-cache');
      
      res.end(reportBuffer);
      
    } catch (error) {
      console.error('KRA monthly report generation error:', error);
      res.status(500).json({ 
        error: 'Failed to generate KRA monthly report',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get('/api/reports/metrics', async (req, res) => {
    try {
      const employees = await storage.getAllEmployees();
      const timeEntries = await storage.getAllTimeEntriesWithTaskTodo();
      const tasks = await storage.getAllTasks();
      
      const metrics = {
        totalEmployees: employees.length,
        activeEmployees: employees.filter(emp => emp.isActive).length,
        totalTimeEntries: timeEntries.length,
        totalTasks: tasks.length,
        completedTasks: tasks.filter(task => task.status === 'completed').length,
        totalHours: timeEntries.reduce((sum, entry) => sum + entry.hours, 0)
      };
      
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch metrics' });
    }
  });

  app.get('/api/recent-activity', async (req, res) => {
    try {
      const timeEntries = await storage.getAllTimeEntries();
      const employees = await storage.getAllEmployees();
      const employeeMap = new Map(employees.map(emp => [emp.id, emp]));
      
      const recentEntries = timeEntries
        .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
        .slice(0, 10)
        .map(entry => ({
          ...entry,
          employeeName: employeeMap.get(entry.employeeId!)?.name || 'Unknown'
        }));
      
      res.json(recentEntries);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch recent activity' });
    }
  });

  // Profile management
  app.post('/api/profile/:id', async (req, res) => {
    try {
      const employee = await storage.updateEmployee(req.params.id, req.body);
      res.json(employee);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update profile' });
    }
  });

  // Helper function to ensure directory exists
  async function ensureDirectoryExists(dirPath: string) {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
    }
  }

  // Helper function to save file locally
  async function saveFileLocally(objectKey: string, buffer: Buffer): Promise<void> {
    const localStorageDir = path.join(process.cwd(), 'uploads');
    await ensureDirectoryExists(localStorageDir);
    
    const fileName = objectKey.replace('uploads/', '');
    const filePath = path.join(localStorageDir, fileName);
    
    await fs.writeFile(filePath, buffer);
    console.log('File saved locally:', filePath);
  }

  // Helper function to serve local file
  async function serveLocalFile(objectKey: string, res: any): Promise<void> {
    const localStorageDir = path.join(process.cwd(), 'uploads');
    const fileName = objectKey.replace('uploads/', '');
    const filePath = path.join(localStorageDir, fileName);
    
    try {
      await fs.access(filePath);
      
      // Determine content type based on file extension
      const ext = path.extname(filePath).toLowerCase();
      let contentType = 'application/octet-stream';
      
      switch (ext) {
        case '.jpg':
        case '.jpeg':
          contentType = 'image/jpeg';
          break;
        case '.png':
          contentType = 'image/png';
          break;
        case '.gif':
          contentType = 'image/gif';
          break;
        case '.webp':
          contentType = 'image/webp';
          break;
      }
      
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
      
      const fileBuffer = await fs.readFile(filePath);
      res.send(fileBuffer);
    } catch (error) {
      throw new Error(`Local file not found: ${filePath}`);
    }
  }

  // Configure multer for file uploads
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed'));
      }
    },
  });

  // Direct file upload endpoint
  app.post('/api/profile/upload-photo/direct', authenticate, upload.single('photo'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      // Only employees can upload profile photos for themselves
      // Admin users should not be uploading photos via this endpoint
      if (!req.employee) {
        return res.status(403).json({ error: 'Employee authentication required for profile photo upload' });
      }
      
      const employeeId = req.employee.id;
      const fileExtension = path.extname(req.file.originalname || '.jpg');
      const objectKey = `uploads/${randomUUID()}${fileExtension}`;
      let uploadSuccess = false;
      
      try {
        // Try to upload to object storage
        const objectStorageService = new ObjectStorageService();
        await objectStorageService.uploadFileToStorage(objectKey, req.file.buffer, req.file.mimetype);
        uploadSuccess = true;
        console.log('Successfully uploaded to object storage:', objectKey);
      } catch (storageError) {
        console.error('Object storage upload failed, using local storage fallback:', storageError);
        
        // Fallback: save file locally
        try {
          await saveFileLocally(objectKey, req.file.buffer);
          console.log('Successfully saved file locally as fallback:', objectKey);
        } catch (localError) {
          console.error('Local storage fallback also failed:', localError);
          return res.status(500).json({ error: 'Failed to save file to both object storage and local storage' });
        }
      }

      // Update employee profile photo with object key
      await storage.updateEmployee(employeeId, { profilePhoto: objectKey });
      
      res.json({ 
        success: true, 
        objectKey: objectKey,
        photoUrl: `/api/profile/photo/${employeeId}`,
        storageSuccess: uploadSuccess
      });
    } catch (error) {
      console.error('Failed to upload photo:', error);
      res.status(500).json({ 
        error: 'Failed to upload photo',
        details: process.env.NODE_ENV === 'development' ? (error as any)?.message : undefined
      });
    }
  });

  // Legacy endpoint for backward compatibility (now returns direct upload info)
  app.post('/api/profile/upload-photo/url', authenticate, async (req, res) => {
    try {
      res.json({ 
        success: true, 
        method: 'POST',
        url: '/api/profile/upload-photo/direct',
        directUpload: true
      });
    } catch (error) {
      console.error('Failed to provide upload info:', error);
      res.status(500).json({ 
        error: 'Failed to provide upload info',
        details: process.env.NODE_ENV === 'development' ? (error as any)?.message : 'Service temporarily unavailable'
      });
    }
  });

  // Complete profile photo upload and update employee record
  app.post('/api/profile/upload-photo', authenticate, async (req, res) => {
    try {
      const { objectKey } = req.body;
      
      if (!objectKey) {
        return res.status(400).json({ error: 'Object key is required' });
      }

      // Only employees can upload profile photos for themselves
      if (!req.employee) {
        return res.status(403).json({ error: 'Employee authentication required for profile photo upload' });
      }
      
      const employeeId = req.employee.id;

      // Store only the object key in the database (not the full path)
      await storage.updateEmployee(employeeId, { profilePhoto: objectKey });
      
      res.json({ 
        success: true, 
        objectKey: objectKey,
        photoUrl: `/api/profile/photo/${employeeId}`
      });
    } catch (error) {
      console.error('Failed to complete photo upload:', error);
      res.status(500).json({ error: 'Failed to complete photo upload' });
    }
  });

  app.put('/api/profile/:id/photo', authenticate, async (req, res) => {
    try {
      const { photoUrl } = req.body;
      await storage.updateEmployee(req.params.id, { profilePhoto: photoUrl });
      res.json({ success: true, photoUrl });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update profile photo' });
    }
  });

  // Serve profile photo with authentication
  app.get('/api/profile/photo/:employeeId', authenticate, async (req, res) => {
    try {
      const { employeeId } = req.params;
      
      // Check if user can access this photo (admin or employee accessing their own photo)
      const isAdmin = req.user?.role === 'admin';
      const isEmployeeAccessingOwnPhoto = req.employee?.id === employeeId;
      
      if (!isAdmin && !isEmployeeAccessingOwnPhoto) {
        return res.status(403).json({ error: 'Access denied: can only access your own photo or admin access required' });
      }
      
      const employee = await storage.getEmployee(employeeId);
      if (!employee?.profilePhoto) {
        return res.status(404).json({ error: 'Photo not found' });
      }
      
      const objectStorageService = new ObjectStorageService();
      
      try {
        // Try to get a signed read URL first
        const signedUrl = await objectStorageService.getSignedReadUrl(employee.profilePhoto);
        
        // Redirect to signed URL
        res.redirect(302, signedUrl);
        return;
      } catch (signError) {
        console.error('Failed to generate signed URL, trying direct stream:', signError);
        
        try {
          // Try to stream the file directly from object storage
          const file = await objectStorageService.getObjectEntityFileByKey(employee.profilePhoto);
          await objectStorageService.downloadObject(file, res, 3600);
          return;
        } catch (streamError) {
          console.error('Object storage direct stream failed, trying local file fallback:', streamError);
          
          // Final fallback: serve from local storage
          try {
            await serveLocalFile(employee.profilePhoto, res);
            return;
          } catch (localError) {
            console.error('Local file fallback also failed:', localError);
            throw new Error('File not available in object storage or local storage');
          }
        }
      }
    } catch (error) {
      console.error('Failed to serve profile photo:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to serve photo' });
      }
    }
  });
  
  // Get profile photo URL (returns URL to backend endpoint)
  app.get('/api/profile/:id/photo-url', async (req, res) => {
    try {
      const employee = await storage.getEmployee(req.params.id);
      if (!employee?.profilePhoto) {
        return res.status(404).json({ error: 'Photo not found' });
      }
      
      // Return URL to our backend endpoint
      res.json({ photoUrl: `/api/profile/photo/${req.params.id}` });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch photo URL' });
    }
  });

  // Serve object storage files
  app.get('/objects/*', async (req, res) => {
    try {
      const objectPath = req.path; // e.g. /objects/uploads/abc
      console.log(`Attempting to serve object: ${objectPath}`);
      
      const objectStorageService = new ObjectStorageService();
      const file = await objectStorageService.getObjectEntityFile(objectPath);
      await objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error('Error serving object:', req.path, error);
      
      let code = 500;
      let errorMessage = 'Error serving object';
      
      if ((error as any)?.name === 'ObjectNotFoundError') {
        code = 404;
        errorMessage = 'Object not found';
      } else if ((error as any)?.message?.includes('no allowed resources')) {
        code = 503;
        errorMessage = 'Object storage temporarily unavailable - authentication issue';
        console.error('Object storage authentication failed. This may be a temporary Replit sidecar issue.');
      } else if ((error as any)?.status === 401) {
        code = 503;
        errorMessage = 'Object storage authentication failed';
      }
      
      if (!res.headersSent) {
        res.status(code).json({ 
          error: errorMessage,
          path: req.path,
          details: process.env.NODE_ENV === 'development' ? (error as any)?.message : undefined
        });
      }
    }
  });

  // Messaging endpoints (stubs)
  app.post('/api/send-bulk-message', async (req, res) => {
    try {
      const { message } = req.body;
      const employees = await storage.getAllEmployees();
      const activeEmployees = employees.filter(emp => emp.isActive);
      
      // In a real implementation, this would send via Telegram/WhatsApp
      console.log(`Sending message to ${activeEmployees.length} employees: ${message}`);
      
      res.json({ success: true, sentTo: activeEmployees.length });
    } catch (error) {
      res.status(500).json({ error: 'Failed to send messages' });
    }
  });

  app.get('/api/telegram/status', async (req, res) => {
    res.json({ connected: true, botName: 'MrTracker Bot' });
  });

  app.post('/api/telegram/send-bulk', async (req, res) => {
    try {
      const { messageType } = req.body;
      const employees = await storage.getAllEmployees();
      const activeEmployees = employees.filter(emp => emp.isActive);
      
      console.log(`Sending ${messageType} messages to ${activeEmployees.length} employees`);
      
      res.json({ success: true, sentTo: activeEmployees.length });
    } catch (error) {
      res.status(500).json({ error: 'Failed to send bulk messages' });
    }
  });

  app.get('/api/bot-conversations', async (req, res) => {
    try {
      // Return empty conversations for now
      res.json([]);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch conversations' });
    }
  });

  // ADMIN AUTHENTICATION SYSTEM
  
  // Secure admin login endpoint with session management
  app.post('/api/admin/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
      }
      
      // Use secure authentication method from storage
      const user = await storage.authenticateUser(username, password);
      
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      
      // Check if user has admin or team_lead role
      if (user.role !== 'admin' && user.role !== 'team_lead') {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }
      
      // Create secure session
      req.session.userId = user.id;
      req.session.userRole = user.role;
      
      // Return user data without password
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // Secure logout endpoint
  app.post('/api/admin/logout', authenticate, (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
        return res.status(500).json({ error: 'Logout failed' });
      }
      
      res.clearCookie('connect.sid');
      res.json({ success: true });
    });
  });

  // UNIFIED LOGIN ENDPOINT - Phone number-based authentication for all users
  app.post('/api/login', authLimiter, async (req, res) => {
    try {
      const { phoneNumber } = req.body;
      
      if (!phoneNumber?.trim()) {
        return res.status(400).json({ error: 'Phone number is required' });
      }
      
      // Normalize phone number (remove spaces, dashes, etc.)
      const normalizedPhone = phoneNumber.trim().replace(/[\s\-\(\)]/g, '');
      
      // Input validation - basic phone number format
      if (!/^\+?[1-9]\d{6,14}$/.test(normalizedPhone)) {
        return res.status(400).json({ error: 'Invalid phone number format' });
      }
      
      const authResult = await storage.authenticateByPhone(normalizedPhone);
      
      if (!authResult) {
        // Uniform error message to prevent user enumeration attacks
        return res.status(401).json({ error: 'Invalid credentials or account inactive' });
      }

      const { employee, isAdmin } = authResult;
      
      // Regenerate session ID for security (prevent session fixation)
      req.session.regenerate((err) => {
        if (err) {
          console.error('Session regeneration error:', err);
          return res.status(500).json({ error: 'Authentication failed' });
        }
        
        // Create session based on role
        req.session.employeeId = employee.id;
        
        if (isAdmin) {
          // For admin phone number, also create admin user session
          req.session.role = 'admin';
        } else {
          // Regular employee session
          req.session.role = 'employee';
        }
        
        // Save session
        req.session.save((err) => {
          if (err) {
            console.error('Session save error:', err);
            return res.status(500).json({ error: 'Authentication failed' });
          }
          
          // Return success response with role info
          res.json({ 
            success: true,
            employee: {
              id: employee.id,
              name: employee.name,
              department: employee.department
            },
            isAdmin: isAdmin
          });
        });
      });
    } catch (error) {
      console.error('Employee login error:', error);
      res.status(500).json({ error: 'Authentication failed' });
    }
  });
  
  // EMPLOYEE LOGOUT ENDPOINT
  app.post('/api/employees/logout', (req, res) => {
    try {
      req.session.destroy((err) => {
        if (err) {
          console.error('Employee logout error:', err);
          return res.status(500).json({ error: 'Logout failed' });
        }
        res.clearCookie('connect.sid'); // Clear the session cookie
        res.json({ success: true });
      });
    } catch (error) {
      console.error('Employee logout error:', error);
      res.status(500).json({ error: 'Logout failed' });
    }
  });
  
  // EMPLOYEE SESSION INFO ENDPOINT moved above to avoid route collision

  // NOTE: Secure middleware now imported from ./middleware/auth
  // Old insecure requireAdmin middleware has been replaced with secure session-based authentication

  // USER MANAGEMENT ENDPOINTS (Admin only)
  
  // Get all users
  app.get('/api/admin/users', authenticate, requireAdmin, async (req, res) => {
    try {
      const employees = await storage.getAllEmployees();
      res.json(employees);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch employees' });
    }
  });

  // Get specific user
  app.get('/api/admin/users/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      const { password, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch user' });
    }
  });

  // Create new user
  app.post('/api/admin/users', authenticate, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertEmployeeSchema.parse(req.body);
      const employee = await storage.createEmployee(validatedData);
      res.status(201).json(employee);
    } catch (error) {
      res.status(400).json({ error: 'Invalid employee data', details: error });
    }
  });

  // Update user
  app.put('/api/admin/users/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertEmployeeSchema.partial().parse(req.body);
      const employee = await storage.updateEmployee(req.params.id, validatedData);
      res.json(employee);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update employee', details: error });
    }
  });

  // Delete user
  app.delete('/api/admin/users/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteEmployee(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Employee not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: 'Failed to delete employee' });
    }
  });

  // TEAM MANAGEMENT ENDPOINTS (Admin only)
  
  // Get all teams
  app.get('/api/admin/teams', authenticate, requireAdmin, async (req, res) => {
    try {
      const teams = await storage.getAllTeams();
      res.json(teams);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch teams' });
    }
  });

  // Get specific team
  app.get('/api/admin/teams/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const team = await storage.getTeam(req.params.id);
      if (!team) {
        return res.status(404).json({ error: 'Team not found' });
      }
      res.json(team);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch team' });
    }
  });

  // Create new team
  app.post('/api/admin/teams', authenticate, requireAdmin, async (req, res) => {
    try {
      const team = await storage.createTeam(req.body);
      res.status(201).json(team);
    } catch (error) {
      res.status(400).json({ error: 'Invalid team data', details: error });
    }
  });

  // Update team
  app.put('/api/admin/teams/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const team = await storage.updateTeam(req.params.id, req.body);
      res.json(team);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update team' });
    }
  });

  // Delete team
  app.delete('/api/admin/teams/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteTeam(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Team not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: 'Failed to delete team' });
    }
  });

  // DEPARTMENT MANAGEMENT ENDPOINTS (Admin only)
  
  // Get all departments
  app.get('/api/departments', authenticate, async (req, res) => {
    try {
      const departments = await storage.getAllDepartments();
      res.json(departments);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch departments' });
    }
  });

  // Get specific department
  app.get('/api/departments/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const department = await storage.getDepartment(req.params.id);
      if (!department) {
        return res.status(404).json({ error: 'Department not found' });
      }
      res.json(department);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch department' });
    }
  });

  // Create new department
  app.post('/api/departments', authenticate, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertDepartmentSchema.parse(req.body);
      const department = await storage.createDepartment(validatedData);
      res.status(201).json(department);
    } catch (error) {
      res.status(400).json({ error: 'Invalid department data', details: error });
    }
  });

  // Update department
  app.patch('/api/departments/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertDepartmentSchema.partial().parse(req.body);
      const department = await storage.updateDepartment(req.params.id, validatedData);
      res.json(department);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update department' });
    }
  });

  // Delete department
  app.delete('/api/departments/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteDepartment(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Department not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: 'Failed to delete department' });
    }
  });

  // TODO MANAGEMENT ENDPOINTS (Admin only)
  
  // Get all todos with optional department filter
  app.get('/api/admin/todos', authenticate, requireAdmin, async (req, res) => {
    try {
      const { department } = req.query;
      
      if (department) {
        const todos = await storage.getTodosByDepartment(department as string);
        res.json(todos);
      } else {
        const todos = await storage.getAllTodos();
        res.json(todos);
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch todos' });
    }
  });

  // Get specific todo
  app.get('/api/admin/todos/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const todo = await storage.getTodo(req.params.id);
      if (!todo) {
        return res.status(404).json({ error: 'Todo not found' });
      }
      res.json(todo);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch todo' });
    }
  });

  // Create new todo
  app.post('/api/admin/todos', authenticate, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertTodoSchema.parse(req.body);
      
      // Get department from authenticated user (either req.user or req.employee)
      let department: string;
      
      if (req.user?.username) {
        department = req.user.username;
      } else if (req.employee?.name) {
        department = req.employee.name;
      } else {
        return res.status(401).json({ error: 'Authentication required: no valid user session found' });
      }
      
      // Auto-populate department from authenticated user
      const todoData = {
        ...validatedData,
        department // Use authenticated user's identifier as department
      };
      
      const todo = await storage.createTodo(todoData);
      res.status(201).json(todo);
    } catch (error) {
      res.status(400).json({ error: 'Invalid todo data', details: error });
    }
  });

  // Update todo
  app.patch('/api/admin/todos/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertTodoSchema.partial().parse(req.body);
      
      // Note: Department is auto-managed and not updateable via API
      // Remove any department field from update data to prevent manual changes
      const { department, ...updateData } = validatedData as any;
      
      const todo = await storage.updateTodo(req.params.id, updateData);
      res.json(todo);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update todo' });
    }
  });

  // Delete todo
  app.delete('/api/admin/todos/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteTodo(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Todo not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: 'Failed to delete todo' });
    }
  });


  // DEPRECATED: Link tasks to todo (deprecated - use todoId in tasks table instead)
  app.post('/api/admin/todos/:id/link-tasks', authenticate, requireAdmin, async (req, res) => {
    try {
      res.status(410).json({ 
        error: 'This endpoint is deprecated', 
        message: 'Use todoId field when creating/updating tasks instead of linking them after creation',
        deprecatedSince: '2025-09-12'
      });
    } catch (error) {
      res.status(400).json({ error: 'Failed to link tasks to todo' });
    }
  });

  // Employee-specific todos endpoint (filters out hidden todos for the authenticated user)
  app.get('/api/todos', authenticate, async (req, res) => {
    try {
      const { department } = req.query;
      
      // Get employeeId from authenticated session
      let employeeId: string;
      if (req.employee) {
        employeeId = req.employee.id;
      } else if (req.user && req.user.role === 'admin') {
        // For admin users, we could show all todos or require explicit employeeId
        // For now, admins can see all todos without hiding (use admin endpoints)
        if (department) {
          const todos = await storage.getTodosByDepartment(department as string);
          res.json(todos);
        } else {
          const todos = await storage.getAllTodos();
          res.json(todos);
        }
        return;
      } else {
        return res.status(403).json({ error: 'Employee session required' });
      }
      
      // Filter todos by employee (excluding hidden ones)
      if (department) {
        const todos = await storage.getTodosByDepartmentForEmployee(department as string, employeeId);
        res.json(todos);
      } else {
        const todos = await storage.getAllTodosForEmployee(employeeId);
        res.json(todos);
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch todos' });
    }
  });

  // Hide todo for current authenticated user
  app.post('/api/todos/:id/hide', authenticate, async (req, res) => {
    try {
      const todoId = req.params.id;
      
      // Get employeeId from authenticated session
      let employeeId: string;
      if (req.employee) {
        employeeId = req.employee.id;
      } else if (req.user) {
        // For admin users, require explicit employeeId in request body
        const { employeeId: requestedEmployeeId } = req.body;
        if (!requestedEmployeeId) {
          return res.status(400).json({ error: 'Admin users must specify employeeId in request body' });
        }
        employeeId = requestedEmployeeId;
      } else {
        return res.status(403).json({ error: 'Authentication required' });
      }
      
      const success = await storage.hideTodoForEmployee(employeeId, todoId);
      if (success) {
        res.json({ message: 'Todo hidden successfully', todoId, employeeId });
      } else {
        res.status(500).json({ error: 'Failed to hide todo' });
      }
    } catch (error) {
      if (error instanceof Error && error.message === 'Todo not found') {
        res.status(404).json({ error: 'Todo not found' });
      } else {
        res.status(500).json({ error: 'Failed to hide todo' });
      }
    }
  });

  // Unhide todo for current authenticated user
  app.post('/api/todos/:id/unhide', authenticate, async (req, res) => {
    try {
      const todoId = req.params.id;
      
      // Get employeeId from authenticated session
      let employeeId: string;
      if (req.employee) {
        employeeId = req.employee.id;
      } else if (req.user) {
        // For admin users, require explicit employeeId in request body
        const { employeeId: requestedEmployeeId } = req.body;
        if (!requestedEmployeeId) {
          return res.status(400).json({ error: 'Admin users must specify employeeId in request body' });
        }
        employeeId = requestedEmployeeId;
      } else {
        return res.status(403).json({ error: 'Authentication required' });
      }
      
      const success = await storage.unhideTodoForEmployee(employeeId, todoId);
      if (success) {
        res.json({ message: 'Todo unhidden successfully', todoId, employeeId });
      } else {
        res.status(500).json({ error: 'Failed to unhide todo' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to unhide todo' });
    }
  });

  // Get hidden todos for current authenticated user
  app.get('/api/todos/hidden', authenticate, async (req, res) => {
    try {
      // Get employeeId from authenticated session
      let employeeId: string;
      if (req.employee) {
        employeeId = req.employee.id;
      } else if (req.user) {
        const { employeeId: requestedEmployeeId } = req.query;
        if (!requestedEmployeeId || typeof requestedEmployeeId !== 'string') {
          return res.status(400).json({ error: 'Admin users must specify employeeId in query parameter' });
        }
        employeeId = requestedEmployeeId;
      } else {
        return res.status(403).json({ error: 'Authentication required' });
      }
      
      const hiddenTodos = await storage.getHiddenTodosForEmployee(employeeId);
      res.json(hiddenTodos);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch hidden todos' });
    }
  });

  // Check if todo is hidden by current authenticated user
  app.get('/api/todos/:id/hidden-status', authenticate, async (req, res) => {
    try {
      const todoId = req.params.id;
      
      // Get employeeId from authenticated session
      let employeeId: string;
      if (req.employee) {
        employeeId = req.employee.id;
      } else if (req.user) {
        const { employeeId: requestedEmployeeId } = req.query;
        if (!requestedEmployeeId || typeof requestedEmployeeId !== 'string') {
          return res.status(400).json({ error: 'Admin users must specify employeeId in query parameter' });
        }
        employeeId = requestedEmployeeId;
      } else {
        return res.status(403).json({ error: 'Authentication required' });
      }
      
      const isHidden = await storage.isTodoHiddenByEmployee(employeeId, todoId);
      res.json({ todoId, employeeId, isHidden });
    } catch (error) {
      res.status(500).json({ error: 'Failed to check todo hidden status' });
    }
  });

  // ADMIN DASHBOARD ENDPOINTS
  
  // Get admin dashboard stats
  app.get('/api/admin/dashboard', authenticate, requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const employees = await storage.getAllEmployees();
      const teams = await storage.getAllTeams();
      const tasks = await storage.getAllTasks();
      const timeEntries = await storage.getAllTimeEntries();
      
      const stats = {
        users: {
          total: users.length,
          active: users.filter(user => user.isActive).length,
          admins: users.filter(user => user.role === 'admin').length,
          teamLeads: users.filter(user => user.role === 'team_lead').length
        },
        employees: {
          total: employees.length,
          active: employees.filter(emp => emp.isActive).length,
          byDepartment: employees.reduce((acc, emp) => {
            acc[emp.department] = (acc[emp.department] || 0) + 1;
            return acc;
          }, {} as Record<string, number>)
        },
        teams: {
          total: teams.length
        },
        tasks: {
          total: tasks.length,
          completed: tasks.filter(task => task.status === 'completed').length,
          pending: tasks.filter(task => task.status === 'pending').length,
          inProgress: tasks.filter(task => task.status === 'in_progress').length
        },
        timeEntries: {
          total: timeEntries.length,
          totalHours: timeEntries.reduce((sum, entry) => sum + entry.hours, 0),
          thisMonth: timeEntries.filter(entry => {
            const entryMonth = new Date(entry.date).getMonth();
            const currentMonth = new Date().getMonth();
            return entryMonth === currentMonth;
          }).length
        }
      };
      
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch dashboard stats' });
    }
  });

  // Get team progress overview
  app.get('/api/admin/team-progress', authenticate, requireAdmin, async (req, res) => {
    try {
      const teams = await storage.getAllTeams();
      const users = await storage.getAllUsers();
      const employees = await storage.getAllEmployees();
      const tasks = await storage.getAllTasks();
      const timeEntries = await storage.getAllTimeEntries();
      
      const teamProgress = teams.map(team => {
        const teamUsers = users.filter(user => user.teamId === team.id);
        // Since employees and users are separate entities without direct relationship,
        // we'll show all employees for now. In a complete system, you'd need a proper
        // relationship between users and employees (e.g., through matching email/phone)
        const teamEmployees = employees.filter(emp => emp.isActive);
        
        const teamTasks = tasks.filter(task => 
          teamEmployees.some(emp => emp.id === task.employeeId)
        );
        
        const teamTimeEntries = timeEntries.filter(entry => 
          teamEmployees.some(emp => emp.id === entry.employeeId)
        );
        
        return {
          team,
          members: teamUsers.length,
          employees: teamEmployees.length,
          tasks: {
            total: teamTasks.length,
            completed: teamTasks.filter(task => task.status === 'completed').length,
            completionRate: teamTasks.length > 0 ? 
              (teamTasks.filter(task => task.status === 'completed').length / teamTasks.length * 100) : 0
          },
          timeEntries: {
            total: teamTimeEntries.length,
            totalHours: teamTimeEntries.reduce((sum, entry) => sum + entry.hours, 0)
          }
        };
      });
      
      res.json(teamProgress);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch team progress' });
    }
  });

  // USER CREATION WITH CREDENTIALS GENERATION
  
  // Generate secure login credentials for new user
  app.post('/api/admin/users/generate-credentials', authenticate, requireAdmin, async (req, res) => {
    try {
      const { fullName, email, role, teamId } = req.body;
      
      // Generate username and password
      const username = email || fullName.toLowerCase().replace(/\s+/g, '.');
      const password = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8);
      
      const userData = {
        username,
        email,
        password,
        fullName,
        role: role || 'user',
        teamId,
        isActive: true
      };
      
      const user = await storage.createUser(userData);
      
      // Return credentials (in real app, this would be sent securely)
      res.status(201).json({
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          teamId: user.teamId
        },
        credentials: {
          username,
          password,
          loginUrl: '/admin/login'
        }
      });
    } catch (error) {
      res.status(400).json({ error: 'Failed to create user with credentials' });
    }
  });

  // TEST ENDPOINTS for debugging Excel issues
  
  // Simple test Excel endpoint
  app.get('/api/test/simple-excel', authenticate, (req, res) => {
    try {
      console.log('Simple Excel test endpoint called');
      
      // Create minimal Excel data
      const data = [
        { Name: 'John', Age: 30, Department: 'IT' },
        { Name: 'Jane', Age: 25, Department: 'HR' },
        { Name: 'Bob', Age: 35, Department: 'Finance' }
      ];
      
      console.log('Test data created:', data);
      
      // Create workbook with minimal configuration
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
      
      console.log('Workbook sheets:', wb.SheetNames);
      console.log('Sheet data sample:', XLSX.utils.sheet_to_json(ws, { header: 1 }).slice(0, 3));
      
      // Generate buffer with different configurations
      const buffer = XLSX.write(wb, { 
        type: 'buffer', 
        bookType: 'xlsx',
        compression: true
      });
      
      console.log('Buffer generated - length:', buffer.length, 'bytes');
      console.log('Buffer type:', typeof buffer);
      console.log('Buffer first 10 bytes:', Array.from(buffer.slice(0, 10)).map((b) => (b as number).toString(16).padStart(2, '0')).join(' '));
      
      // Send with proper headers
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="simple-test.xlsx"');
      res.setHeader('Content-Length', buffer.length.toString());
      res.setHeader('X-No-Compression', '1');
      res.setHeader('Cache-Control', 'no-cache');
      
      console.log('Headers set, sending buffer');
      res.end(buffer);
      
    } catch (error) {
      console.error('Simple Excel test error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Alternative Excel generation method test
  app.get('/api/test/alt-excel', authenticate, (req, res) => {
    try {
      console.log('Alternative Excel test endpoint called');
      
      const data = [
        { Name: 'Test1', Value: 100 },
        { Name: 'Test2', Value: 200 }
      ];
      
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'TestSheet');
      
      // Try alternative buffer generation method
      const arrayBuffer = XLSX.write(wb, { 
        type: 'array', 
        bookType: 'xlsx' 
      });
      const buffer = Buffer.from(arrayBuffer);
      
      console.log('Alternative buffer generated - length:', buffer.length, 'bytes');
      console.log('Alternative buffer first 10 bytes:', Array.from(buffer.slice(0, 10)).map(b => b.toString(16).padStart(2, '0')).join(' '));
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="alt-test.xlsx"');
      res.setHeader('Content-Length', buffer.length.toString());
      
      res.end(buffer);
      
    } catch (error) {
      console.error('Alternative Excel test error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}