import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiRequest } from './queryClient';

export interface User {
  id: string;
  username: string;
  email?: string;
  fullName: string;
  role: 'admin' | 'team_lead' | 'user';
  teamId?: string;
  isActive: boolean;
  designation?: string;
  createdAt: Date;
  lastLoginAt?: Date;
}

export interface Employee {
  id: string;
  name: string;
  phoneNumber: string;
  department: string;
  isActive: boolean;
  profilePhoto?: string;
  designation?: string;
}

interface AuthContextType {
  // Admin authentication
  user: User | null;
  // Employee authentication
  employee: Employee | null;
  // Common state
  isLoading: boolean;
  isAuthenticated: boolean;
  hasAdminAccess: boolean;
  // Phone-based login (works for both admin and employee)
  login: (phoneNumber: string) => Promise<void>;
  // Employee login (alias for backward compatibility)
  employeeLogin: (phoneNumber: string) => Promise<void>;
  // Universal logout
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user || !!employee;
  const hasAdminAccess = user?.role === 'admin' || user?.role === 'team_lead';

  // Load authentication state from localStorage on app start
  useEffect(() => {
    const storedUser = localStorage.getItem('auth_user');
    const storedEmployee = localStorage.getItem('auth_employee');
    
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
      } catch (error) {
        console.error('Failed to parse stored user:', error);
        localStorage.removeItem('auth_user');
      }
    }
    
    if (storedEmployee) {
      try {
        const parsedEmployee = JSON.parse(storedEmployee);
        setEmployee(parsedEmployee);
      } catch (error) {
        console.error('Failed to parse stored employee:', error);
        localStorage.removeItem('auth_employee');
      }
    }
    
    setIsLoading(false);
  }, []);

  const login = async (phoneNumber: string) => {
    setIsLoading(true);
    try {
      const response = await apiRequest('POST', '/api/login', { phoneNumber });
      const data = await response.json();
      
      if (data.success && data.employee) {
        if (data.isAdmin) {
          // Set as admin user
          const adminUser = {
            id: data.employee.id,
            username: 'admin',
            fullName: data.employee.name,
            role: 'admin' as const,
            email: 'admin@company.com',
            isActive: true,
            createdAt: new Date(),
          };
          setUser(adminUser);
          localStorage.setItem('auth_user', JSON.stringify(adminUser));
          // Clear employee data when logging in as admin
          setEmployee(null);
          localStorage.removeItem('auth_employee');
        } else {
          // Set as regular employee
          const employeeData = {
            ...data.employee,
            phoneNumber: phoneNumber, // Include phone number for employee
            isActive: true
          };
          setEmployee(employeeData);
          localStorage.setItem('auth_employee', JSON.stringify(employeeData));
          // Clear admin user data when logging in as employee
          setUser(null);
          localStorage.removeItem('auth_user');
        }
      } else {
        throw new Error('Login failed');
      }
    } catch (error) {
      setUser(null);
      setEmployee(null);
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_employee');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Keep old method for backward compatibility but now calls the unified login
  const employeeLogin = async (phoneNumber: string) => {
    return login(phoneNumber);
  };

  const logout = async () => {
    try {
      // Use unified logout endpoint
      await apiRequest('POST', '/api/auth/logout', {});
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Always clear all client state
      setUser(null);
      setEmployee(null);
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_employee');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        employee,
        isLoading,
        login,
        employeeLogin,
        logout,
        isAuthenticated,
        hasAdminAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// NOTE: Removed useAuthHeaders hook - was security vulnerability
// Authentication now handled by secure httpOnly cookies