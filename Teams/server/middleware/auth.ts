import type { Request, Response, NextFunction } from "express";
import { storage } from "../storage";
import type { User } from "@shared/schema";

// Extend Express Request type to include user and Session type to include userId
declare global {
  namespace Express {
    interface Request {
      user?: User;
      employee?: import("@shared/schema").Employee;
    }
  }
}

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    employeeId?: string;
    role?: string;
    userRole?: string; // For admin user roles
  }
}

// Session-based authentication middleware - supports both admin users and employees
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.session?.userId;
    const employeeId = req.session?.employeeId;
    const sessionRole = req.session?.role;
    
    // Check for either admin user session OR employee session
    if (!userId && !employeeId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Handle ADMIN USER session
    if (userId && sessionRole !== 'employee') {
      const user = await storage.getUser(userId);
      
      if (!user || !user.isActive) {
        // Clear invalid session
        req.session.destroy((err) => {
          if (err) {
            console.error('Session destroy error:', err);
          }
        });
        return res.status(401).json({ error: 'Invalid session' });
      }

      // Attach user to request for subsequent middleware/routes
      req.user = user;
    }
    
    // Handle EMPLOYEE session (including admin users logged in via unified system)
    if (employeeId && (sessionRole === 'employee' || sessionRole === 'admin')) {
      const employee = await storage.getEmployee(employeeId);
      
      if (!employee || !employee.isActive) {
        // Clear invalid employee session
        req.session.destroy((err) => {
          if (err) {
            console.error('Session destroy error:', err);
          }
        });
        return res.status(401).json({ error: 'Invalid employee session' });
      }

      // Attach employee to request for subsequent middleware/routes
      req.employee = employee;
      
      // Note: req.user remains undefined for employee-only sessions
      // This allows authorization middleware to distinguish between admin and employee sessions
    }
    
    // Validate we have at least one valid authentication
    if (!req.user && !req.employee) {
      return res.status(401).json({ error: 'Authentication failed' });
    }
    
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({ error: 'Authentication failed' });
  }
};

// Authorization middleware for admin access
export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  // Check if user is admin via proper role-based authentication OR phone-based admin session
  if ((req.user && req.user.role === 'admin') || (req.employee && req.session?.role === 'admin')) {
    return next();
  }

  return res.status(403).json({ error: 'Admin access required' });
};

// Authorization middleware for team lead or admin access
export const requireTeamLead = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role !== 'admin' && req.user.role !== 'team_lead') {
    return res.status(403).json({ error: 'Team lead or admin privileges required' });
  }

  next();
};

// Authorization middleware for admin-only access (excludes team leads)
export const requireAdminOnly = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin privileges required' });
  }

  next();
};

// Team-based access control middleware
export const requireTeamAccess = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // Admins can access all teams
  if (req.user.role === 'admin') {
    return next();
  }

  // Team leads can access their own team's data
  const requestedTeamId = req.params.teamId || req.body.teamId || req.query.teamId;
  
  if (req.user.role === 'team_lead' && req.user.teamId === requestedTeamId) {
    return next();
  }

  // Regular users can only access their own data
  if (req.user.role === 'user') {
    const requestedUserId = req.params.userId || req.body.userId || req.query.userId;
    if (req.user.id === requestedUserId) {
      return next();
    }
  }

  return res.status(403).json({ error: 'Access denied to team resources' });
};

// Authorization middleware for employee access (employees can only access their own data)
export const requireEmployee = (req: Request, res: Response, next: NextFunction) => {
  if (!req.employee) {
    return res.status(401).json({ error: 'Employee authentication required' });
  }

  // If user is also present (admin), they have full access
  if (req.user) {
    return next();
  }

  // Pure employee session - restrict to own data only
  const requestedEmployeeId = req.params.employeeId || req.params.id || req.body.employeeId || req.query.employeeId;
  
  if (requestedEmployeeId && requestedEmployeeId !== req.employee.id) {
    return res.status(403).json({ error: 'Access denied: can only access your own data' });
  }

  next();
};

// Authorization middleware for admin OR employee self-access
export const requireAdminOrSelf = (req: Request, res: Response, next: NextFunction) => {
  // Admin users have full access
  if (req.user?.role === 'admin') {
    return next();
  }
  
  // Employee sessions can access their own data
  if (req.employee) {
    const requestedEmployeeId = req.params.employeeId || req.params.id || req.body.employeeId || req.query.employeeId;
    
    if (requestedEmployeeId && requestedEmployeeId !== req.employee.id) {
      return res.status(403).json({ error: 'Access denied: can only access your own data' });
    }
    
    return next();
  }
  
  return res.status(401).json({ error: 'Authentication required' });
};

// Optional authentication middleware (doesn't fail if not authenticated)
export const optionalAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.session?.userId;
    const employeeId = req.session?.employeeId;
    const sessionRole = req.session?.role;
    
    // Try to authenticate admin user
    if (userId && sessionRole !== 'employee') {
      const user = await storage.getUser(userId);
      if (user && user.isActive) {
        req.user = user;
      }
    }
    
    // Try to authenticate employee
    if (employeeId && sessionRole === 'employee') {
      const employee = await storage.getEmployee(employeeId);
      if (employee && employee.isActive) {
        req.employee = employee;
      }
    }
    
    next();
  } catch (error) {
    // Continue without authentication on error
    next();
  }
};