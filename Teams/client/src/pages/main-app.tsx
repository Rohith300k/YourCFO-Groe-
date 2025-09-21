import React, { useState, useEffect, useMemo, useCallback, memo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertTriangle, Bell, CheckCircle, Clock, CheckSquare, Plus, Send, BarChart3, Users, Settings, Calendar, TrendingUp, Download, Briefcase, Target, User, Upload, X, LogOut, Trash2, Pencil, ChevronRight, Eye, EyeOff, Loader2, Star, Crown, Heart, Flame, Medal, ListTodo } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, startOfDay, parseISO, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval, isWithinInterval, subDays, startOfWeek, endOfWeek } from "date-fns";
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { queryKeys, invalidationHelpers } from "@/lib/queryKeys";
import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import type { Employee, TimeEntry, Task, TaskWithTodo } from "@shared/schema";
import { getTaskDisplayName, getTaskDisplayDescription, getTaskEstimatedHours } from "@shared/utils/displayHelpers";
import * as XLSX from 'xlsx';
import { ObjectUploader } from "@/components/ObjectUploader";
import { AnimatedLoader, SkeletonLoader } from "@/components/ui/animated-loader";
import { TimeEntryStory } from "@/components/ui/hover-storytelling";


export default function MainApp() {
  const { user, employee, isAuthenticated, hasAdminAccess, logout } = useAuth();
  const [selectedEmployee, setSelectedEmployee] = useState<string>("");
  const [timeDescription, setTimeDescription] = useState("");
  const [timeHours, setTimeHours] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskGroup, setTaskGroup] = useState("");
  const [subGroup, setSubGroup] = useState("");
  const [subSubGroup, setSubSubGroup] = useState("");

  // Favorites state
  const [favoriteTaskIds, setFavoriteTaskIds] = useState<Set<string>>(new Set());
  
  // For editing todos
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  
  // For showing/hiding hidden tasks
  const [showHiddenTasks, setShowHiddenTasks] = useState<boolean>(false);
  
  // For showing/hiding task groups
  const [hiddenGroups, setHiddenGroups] = useState<Set<string>>(new Set());
  const [showHiddenGroups, setShowHiddenGroups] = useState<boolean>(false);
  
  // Auto-select current employee when component loads
  useEffect(() => {
    if (employee?.id && !selectedEmployee) {
      setSelectedEmployee(employee.id);
    }
  }, [employee?.id, selectedEmployee]);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  
  // For quick entry hierarchy
  const [selectedGroup, setSelectedGroup] = useState("");
  const [selectedSubGroup, setSelectedSubGroup] = useState("");
  const [selectedSubSubGroup, setSelectedSubSubGroup] = useState("");
  const [selectedActivity, setSelectedActivity] = useState("");
  const [quickHours, setQuickHours] = useState(0);
  const [employeeId, setEmployeeId] = useState("");
  const [exportMonth, setExportMonth] = useState<string>(format(new Date(), 'yyyy-MM'));
  
  
  // Pivot time analysis export state
  const [pivotExportStartDate, setPivotExportStartDate] = useState<string>(format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd'));
  const [pivotExportEndDate, setPivotExportEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  
  // Authentication state is now managed by AuthProvider
  const isLoggedIn = isAuthenticated;
  const userRole = hasAdminAccess ? 'admin' : 'employee';
  const [taskTimeUpdates, setTaskTimeUpdates] = useState<Record<string, number>>({});
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  // State for Hours by Activity hierarchical navigation
  const [activitySelectedGroup, setActivitySelectedGroup] = useState<string | null>(null);
  const [activitySelectedSubGroup, setActivitySelectedSubGroup] = useState<string | null>(null);

  // State for Team Hours by Activity section  
  const [teamActivityDateRange, setTeamActivityDateRange] = useState<{start: string, end: string}>({
    start: format(startOfMonth(new Date()), 'yyyy-MM'),
    end: format(new Date(), 'yyyy-MM')
  });
  const [teamActivitySelectedMember, setTeamActivitySelectedMember] = useState<string>("all");
  const [teamActivitySelectedGroup, setTeamActivitySelectedGroup] = useState<string | null>(null);
  const [teamActivitySelectedSubGroup, setTeamActivitySelectedSubGroup] = useState<string | null>(null);

  // State for editing users
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [adminFormValues, setAdminFormValues] = useState({
    username: '',
    fullName: '',
    department: '',
    group: 'General'
  });

  const [entryToDelete, setEntryToDelete] = useState<string | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profilePhotoUploadParams, setProfilePhotoUploadParams] = useState<{method: string; url: string; success: boolean; directUpload?: boolean} | null>(null);
  const [photoVersion, setPhotoVersion] = useState(Date.now());
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingTimeEntryId, setEditingTimeEntryId] = useState<string | null>(null);
  const [editTimeEntryData, setEditTimeEntryData] = useState<{
    hours: number;
    description: string;
    activity: string;
    group: string;
  }>({
    hours: 0,
    description: '',
    activity: '',
    group: ''
  });
  const { toast } = useToast();

  // React Query hooks for favorites API
  const { data: favorites, isLoading: favoritesLoading } = useQuery({
    queryKey: queryKeys.api.favorites.all,
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/favorites');
      return await response.json();
    },
    enabled: isAuthenticated && !!employee?.id,
  });

  // Update local state when favorites are loaded
  useEffect(() => {
    if (favorites && Array.isArray(favorites)) {
      // Ensure taskId is converted to string for consistent Set operations
      setFavoriteTaskIds(new Set(favorites.map((fav: any) => String(fav.taskId))));
    }
  }, [favorites]);

  // Add favorite mutation
  const addFavoriteMutation = useMutation({
    mutationFn: async (taskId: string) => {
      return apiRequest('POST', '/api/favorites', { taskId });
    },
    onMutate: async (taskId: string) => {
      // Optimistic update - clone current state before mutation
      const snapshot = new Set(favoriteTaskIds);
      setFavoriteTaskIds(prev => new Set([...Array.from(prev), taskId]));
      return { previousFavorites: snapshot };
    },
    onError: (error, taskId, context) => {
      // Rollback optimistic update
      if (context?.previousFavorites) {
        setFavoriteTaskIds(context.previousFavorites);
      }
      toast({
        title: "Failed to add favorite",
        description: "Please try again.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api', 'favorites'] });
      toast({
        title: "Added to favorites!",
        description: "Task has been added to your favorites.",
      });
    },
  });

  // Remove favorite mutation
  const removeFavoriteMutation = useMutation({
    mutationFn: async (taskId: string) => {
      return apiRequest('DELETE', `/api/favorites/${taskId}`);
    },
    onMutate: async (taskId: string) => {
      // Optimistic update - clone current state before mutation
      const snapshot = new Set(favoriteTaskIds);
      const newFavorites = new Set(favoriteTaskIds);
      newFavorites.delete(taskId);
      setFavoriteTaskIds(newFavorites);
      return { previousFavorites: snapshot };
    },
    onError: (error, taskId, context) => {
      // Rollback optimistic update
      if (context?.previousFavorites) {
        setFavoriteTaskIds(context.previousFavorites);
      }
      toast({
        title: "Failed to remove favorite",
        description: "Please try again.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api', 'favorites'] });
      toast({
        title: "Removed from favorites",
        description: "Task has been removed from your favorites.",
      });
    },
  });

  // Toggle favorite function
  const toggleFavorite = useCallback((taskId: string, event?: React.MouseEvent) => {
    if (event) {
      event.stopPropagation();
    }
    
    if (favoriteTaskIds.has(taskId)) {
      removeFavoriteMutation.mutate(taskId);
    } else {
      addFavoriteMutation.mutate(taskId);
    }
  }, [favoriteTaskIds, addFavoriteMutation, removeFavoriteMutation]);

  // Hours by Activity export mutation
  const exportHoursActivityMutation = useMutation({
    mutationFn: async ({ start, end, memberId, department }: { 
      start: string; 
      end: string; 
      memberId: string; 
      department?: string 
    }) => {
      // Build query parameters with cache-busting timestamp
      const params = new URLSearchParams({
        start,
        end,
        memberId,
        _t: Date.now().toString() // Cache-busting parameter
      });
      
      if (department) {
        params.append('department', department);
      }

      console.log('Fetching Hours by Activity export...', { start, end, memberId, department });

      // Fetch the Excel file as a blob with cache-busting headers
      const response = await fetch(`/api/department/hours-by-activity/export?${params.toString()}`, {
        method: 'GET',
        credentials: 'include', // Important for session-based auth
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        },
        cache: 'no-store' // Prevent browser caching
      });

      console.log('Response status:', response.status, response.statusText);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        console.error('Export failed:', response.status, errorText);
        throw new Error(`Export failed: ${response.statusText}`);
      }

      // Validate content type
      const contentType = response.headers.get('content-type') || '';
      console.log('Response Content-Type:', contentType);
      
      if (!contentType.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') &&
          !contentType.includes('application/vnd.ms-excel')) {
        console.warn('Unexpected content type:', contentType);
      }

      // Get filename from response headers
      const contentDisposition = response.headers.get('content-disposition');
      const filenameMatch = contentDisposition?.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      const filename = filenameMatch && filenameMatch[1] 
        ? filenameMatch[1].replace(/['"]/g, '') 
        : `HoursByActivity_${start.replace('-', '')}-${end.replace('-', '')}.xlsx`;

      // Convert response to blob with explicit type
      const arrayBuffer = await response.arrayBuffer();
      console.log('Response arrayBuffer size:', arrayBuffer.byteLength);
      
      const blob = new Blob([arrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      
      console.log('Created blob size:', blob.size);
      
      // Basic validation - check if blob contains HTML (error page)
      const textSample = await blob.slice(0, 100).text();
      if (textSample.includes('<html>') || textSample.includes('<!DOCTYPE')) {
        console.error('Received HTML response instead of Excel file:', textSample);
        throw new Error('Received HTML response instead of Excel file');
      }
      
      // Create download link and trigger download
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      console.log('Successfully downloaded:', filename, 'Size:', blob.size);
      return { filename, size: blob.size };
    },
    onSuccess: (result) => {
      toast({
        title: "Export Successful",
        description: `Hours by Activity report "${result.filename}" downloaded successfully.`
      });
    },
    onError: (error: any) => {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: error.message || "Failed to export hours by activity. Please try again.",
        variant: "destructive"
      });
    }
  });


  // Pivot Time Analysis Export mutation
  const exportPivotAnalysisMutation = useMutation({
    mutationFn: async ({ startDate, endDate, department }: { startDate: string; endDate: string; department?: string }) => {
      const params = new URLSearchParams({
        startDate,
        endDate,
        _t: Date.now().toString() // Cache-busting parameter
      });
      
      if (department) {
        params.append('department', department);
      }
      
      console.log('Fetching Pivot Time Analysis export...', { startDate, endDate, department });
      
      const response = await fetch(`/api/department/pivot-time-analysis?${params}`, {
        method: 'GET',
        credentials: 'include', // Important for session-based auth
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        },
        cache: 'no-store' // Prevent browser caching
      });
      
      console.log('Response status:', response.status, response.statusText);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));
      
      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        console.error('Pivot analysis export failed:', response.status, errorText);
        try {
          const errorData = JSON.parse(errorText);
          throw new Error(errorData?.error || 'Pivot analysis export failed');
        } catch {
          throw new Error('Pivot analysis export failed');
        }
      }
      
      // Validate content type
      const contentType = response.headers.get('content-type') || '';
      console.log('Response Content-Type:', contentType);
      
      if (!contentType.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') &&
          !contentType.includes('application/vnd.ms-excel')) {
        console.warn('Unexpected content type:', contentType);
      }
      
      // Get the blob data with explicit type
      const arrayBuffer = await response.arrayBuffer();
      console.log('Response arrayBuffer size:', arrayBuffer.byteLength);
      
      const blob = new Blob([arrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      
      console.log('Created blob size:', blob.size);
      
      // Basic validation - check if blob contains HTML (error page)
      const textSample = await blob.slice(0, 100).text();
      if (textSample.includes('<html>') || textSample.includes('<!DOCTYPE')) {
        console.error('Received HTML response instead of Excel file:', textSample);
        throw new Error('Received HTML response instead of Excel file');
      }
      
      // Extract filename from response headers
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'PivotTimeAnalysis_Export.xlsx';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename=([^;]+)/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      console.log('Successfully downloaded:', filename, 'Size:', blob.size);
    },
    onSuccess: () => {
      toast({
        title: "Pivot Time Analysis Export Successful",
        description: "Pivot time analysis has been downloaded as Excel file with detailed breakdown by activities and team members.",
      });
    },
    onError: (error) => {
      console.error('Pivot analysis export error:', error);
      toast({
        title: "Pivot Analysis Export Failed",
        description: error.message || "Unable to export pivot time analysis. Please try again.",
        variant: "destructive"
      });
    }
  });

  // TEST EXCEL DOWNLOAD FUNCTIONS for debugging
  const testSimpleExcelMutation = useMutation({
    mutationFn: async () => {
      console.log('Testing simple Excel download...');
      
      const response = await fetch('/api/test/simple-excel', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        },
        cache: 'no-store'
      });
      
      console.log('Simple Excel test response status:', response.status, response.statusText);
      console.log('Simple Excel test response headers:', Object.fromEntries(response.headers.entries()));
      
      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        console.error('Simple Excel test failed:', response.status, errorText);
        throw new Error(`Simple Excel test failed: ${response.statusText}`);
      }
      
      // Get the blob data
      const arrayBuffer = await response.arrayBuffer();
      console.log('Simple Excel test arrayBuffer size:', arrayBuffer.byteLength);
      
      const blob = new Blob([arrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      
      console.log('Simple Excel test blob size:', blob.size);
      
      // Basic validation - check if blob contains HTML (error page)
      const textSample = await blob.slice(0, 100).text();
      if (textSample.includes('<html>') || textSample.includes('<!DOCTYPE')) {
        console.error('Simple Excel test received HTML response instead of Excel file:', textSample);
        throw new Error('Received HTML response instead of Excel file');
      }
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'simple-test.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      console.log('Simple Excel test download completed:', 'simple-test.xlsx', 'Size:', blob.size);
    },
    onSuccess: () => {
      toast({
        title: "Simple Excel Test Successful",
        description: "simple-test.xlsx has been downloaded successfully.",
      });
    },
    onError: (error) => {
      console.error('Simple Excel test error:', error);
      toast({
        title: "Simple Excel Test Failed", 
        description: error.message || "Unable to download simple Excel test file.",
        variant: "destructive"
      });
    }
  });

  const testAltExcelMutation = useMutation({
    mutationFn: async () => {
      console.log('Testing alternative Excel download...');
      
      const response = await fetch('/api/test/alt-excel', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        },
        cache: 'no-store'
      });
      
      console.log('Alt Excel test response status:', response.status, response.statusText);
      console.log('Alt Excel test response headers:', Object.fromEntries(response.headers.entries()));
      
      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        console.error('Alt Excel test failed:', response.status, errorText);
        throw new Error(`Alt Excel test failed: ${response.statusText}`);
      }
      
      // Get the blob data
      const arrayBuffer = await response.arrayBuffer();
      console.log('Alt Excel test arrayBuffer size:', arrayBuffer.byteLength);
      
      const blob = new Blob([arrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      
      console.log('Alt Excel test blob size:', blob.size);
      
      // Basic validation
      const textSample = await blob.slice(0, 100).text();
      if (textSample.includes('<html>') || textSample.includes('<!DOCTYPE')) {
        console.error('Alt Excel test received HTML response instead of Excel file:', textSample);
        throw new Error('Received HTML response instead of Excel file');
      }
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'alt-test.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      console.log('Alt Excel test download completed:', 'alt-test.xlsx', 'Size:', blob.size);
    },
    onSuccess: () => {
      toast({
        title: "Alternative Excel Test Successful",
        description: "alt-test.xlsx has been downloaded successfully.",
      });
    },
    onError: (error) => {
      console.error('Alt Excel test error:', error);
      toast({
        title: "Alternative Excel Test Failed",
        description: error.message || "Unable to download alternative Excel test file.",
        variant: "destructive"
      });
    }
  });

  // Export loading state
  const isExportingHours = exportHoursActivityMutation.isPending;

  // Handle Hours by Activity export
  const handleHoursActivityExport = async (start: string, end: string, memberId: string) => {
    try {
      await exportHoursActivityMutation.mutateAsync({
        start,
        end,
        memberId,
        department: employee?.department // Pass current user's department for regular users
      });
    } catch (error) {
      // Error handling is done in mutation onError
    }
  };
  
  // Admin-specific data queries
  const { data: adminEmployees } = useQuery<Employee[]>({
    queryKey: queryKeys.api.admin.users.all,
    enabled: userRole === 'admin' && isLoggedIn
  });


  // Optimized query with better caching
  const { data: employees } = useQuery<Employee[]>({
    queryKey: queryKeys.api.employees.all,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Team-wide data queries for admins
  const { data: allTimeEntries } = useQuery<TimeEntry[]>({
    queryKey: queryKeys.api.timeEntries.all,
    enabled: hasAdminAccess && !!employees,
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      if (!hasAdminAccess) return [];
      try {
        const response = await fetch('/api/time-entries/all');
        if (!response.ok) return [];
        const entries = await response.json();
        return entries.map((entry: any) => ({
          ...entry,
          employeeName: employees?.find(emp => emp.id === entry.employeeId)?.name || 'Unknown'
        }));
      } catch (error) {
        console.error('Failed to fetch team time entries:', error);
        return [];
      }
    }
  });

  // Fallback to individual user's data for non-admin users
  const { data: userTimeEntries } = useQuery<TimeEntry[]>({
    queryKey: employee?.id ? queryKeys.api.timeEntries.employee(employee.id) : [],
    enabled: !hasAdminAccess && !!employee?.id,
    queryFn: () => {
      if (!employee?.id) return [];
      return fetch(`/api/time-entries?employeeId=${employee.id}`).then(res => {
        if (!res.ok) return [];
        return res.json();
      });
    }
  });

  // NEW: Department-specific time entries for Team Progress tab
  const { data: departmentTimeEntries } = useQuery<TimeEntry[]>({
    queryKey: employee?.department ? queryKeys.api.timeEntries.department(employee.department) : [],
    enabled: !hasAdminAccess && !!employee?.department,
    queryFn: () => {
      return fetch(`/api/department/time-entries`).then(res => {
        if (!res.ok) return [];
        return res.json();
      });
    }
  });

  // Use appropriate data based on user role - department data for team progress
  const teamTimeEntries = hasAdminAccess ? allTimeEntries : (departmentTimeEntries || userTimeEntries);



  // Get all employees (using already defined employees query above)

  // Get current logged-in employee
  const currentEmployee = employees?.find((emp: Employee) => emp.id === selectedEmployee);

  // Get time entries and tasks for selected employee
  const queryEmployeeId = selectedEmployee;

  const { data: timeEntries } = useQuery<TimeEntry[]>({
    queryKey: queryEmployeeId ? queryKeys.api.timeEntries.employee(queryEmployeeId) : [],
    queryFn: () => {
      if (!queryEmployeeId || !currentEmployee) return [];
      return fetch(`/api/time-entries?employeeId=${queryEmployeeId}`).then(res => {
        if (!res.ok) return [];
        return res.json();
      });
    },
    enabled: !!queryEmployeeId && !!currentEmployee
  });

  const { data: tasks, isLoading: tasksLoading } = useQuery<TaskWithTodo[]>({
    queryKey: queryEmployeeId ? queryKeys.api.tasks.employee(queryEmployeeId) : [],
    queryFn: () => {
      if (!queryEmployeeId || !currentEmployee) return [];
      return fetch(`/api/tasks?employeeId=${queryEmployeeId}`).then(res => {
        if (!res.ok) return [];
        return res.json();
      });
    },
    enabled: !!queryEmployeeId && !!currentEmployee
  });

  // NEW: Department-specific tasks for Team Progress tab
  const { data: departmentTasks } = useQuery<TaskWithTodo[]>({
    queryKey: employee?.department ? queryKeys.api.tasks.department(employee.department) : [],
    enabled: !hasAdminAccess && !!employee?.department,
    queryFn: () => {
      return fetch(`/api/department/tasks`).then(res => {
        if (!res.ok) return [];
        return res.json();
      });
    }
  });

  // Hidden tasks query
  const { data: hiddenTasks, isLoading: hiddenTasksLoading } = useQuery<TaskWithTodo[]>({
    queryKey: ['api', 'tasks', 'hidden'],
    enabled: showHiddenTasks,
    queryFn: () => {
      return fetch('/api/tasks/hidden').then(res => {
        if (!res.ok) throw new Error('Failed to fetch hidden tasks');
        return res.json();
      });
    },
  });

  // NEW: Department-specific employees for Team Progress tab
  const { data: departmentEmployees } = useQuery<Employee[]>({
    queryKey: employee?.department ? queryKeys.api.employees.department(employee.department) : [],
    enabled: !hasAdminAccess && !!employee?.department,
    queryFn: () => {
      return fetch(`/api/department/employees`).then(res => {
        if (!res.ok) return [];
        return res.json();
      });
    }
  });

  // Submit time entry mutation
  const submitTimeMutation = useMutation({
    mutationFn: async (timeData: { description: string; hours: number; employeeId: string; taskId?: string; date?: string }) => {
      const response = await fetch('/api/time-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: timeData.employeeId,
          description: timeData.description,
          hours: timeData.hours,
          taskId: timeData.taskId,
          date: timeData.date ? new Date(timeData.date).toISOString() : new Date().toISOString()
        })
      });
      if (!response.ok) throw new Error('Failed to submit time entry');
      return response.json();
    },
    onSuccess: (data, variables) => {
      setTimeDescription("");
      setTimeHours("");
      // CRITICAL: Cascade invalidation for time entry changes
      invalidationHelpers.invalidateAfterTimeEntryChange(queryClient);
    },
    onError: () => {
      // Keep error notifications for important feedback
      toast({ 
        title: "Error", 
        description: "Failed to submit time entry",
        variant: "destructive"
      });
    }
  });

  // Submit task mutation
  const submitTaskMutation = useMutation({
    mutationFn: async (taskData: { title: string; description: string; employeeId: string; taskGroup: string; subGroup?: string; subSubGroup?: string; status?: string }) => {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
      });
      if (!response.ok) throw new Error('Failed to create task');
      return response.json();
    },
    onSuccess: () => {
      // Removed task creation success popup notification
      setTaskTitle("");
      setTaskDescription("");
      setTaskGroup("");
      setSubGroup("");
      setSubSubGroup("");
      // CRITICAL: Cascade invalidation for task changes
      invalidationHelpers.invalidateAfterTaskChange(queryClient);
    },
    onError: () => {
      toast({ 
        title: "Error", 
        description: "Failed to create task",
        variant: "destructive"
      });
    }
  });

  // Delete task mutation
  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        throw new Error('Failed to delete task');
      }
      return response.json();
    },
    onSuccess: () => {
      // CRITICAL: Cascade invalidation for task deletion
      invalidationHelpers.invalidateAfterTaskChange(queryClient);
      setDeletingTaskId(null);
      toast({
        title: "Task deleted!",
        description: "The task has been removed from your list.",
      });
    },
    onError: (error) => {
      console.error('Error deleting task:', error);
      setDeletingTaskId(null);
      toast({
        title: "Failed to delete task",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Hide task mutation
  const hideTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const response = await apiRequest('POST', `/api/tasks/${taskId}/hide`);
      return response.json();
    },
    onSuccess: () => {
      invalidationHelpers.invalidateAfterTaskChange(queryClient);
      queryClient.invalidateQueries({ queryKey: ['api', 'tasks', 'hidden'] });
      toast({
        title: "Task Hidden",
        description: "Task has been hidden from your view.",
      });
    },
    onError: (error) => {
      console.error('Error hiding task:', error);
      toast({
        title: "Failed to hide task",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Unhide task mutation
  const unhideTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const response = await apiRequest('POST', `/api/tasks/${taskId}/unhide`);
      return response.json();
    },
    onSuccess: () => {
      invalidationHelpers.invalidateAfterTaskChange(queryClient);
      queryClient.invalidateQueries({ queryKey: ['api', 'tasks', 'hidden'] });
      toast({
        title: "Task Unhidden",
        description: "Task is now visible in your view.",
      });
    },
    onError: (error) => {
      console.error('Error unhiding task:', error);
      toast({
        title: "Failed to unhide task",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete time entry mutation
  const deleteTimeMutation = useMutation({
    mutationFn: async (entryId: string) => {
      const response = await apiRequest('DELETE', `/api/time-entries/${entryId}`);
      return response;
    },
    onSuccess: () => {
      toast({ 
        title: "Deleted!", 
        description: "Time entry removed successfully!" 
      });
      // CRITICAL: Cascade invalidation for time entry deletion
      invalidationHelpers.invalidateAfterTimeEntryChange(queryClient);
      setShowDeleteDialog(false);
      setEntryToDelete(null);
    },
    onError: (error) => {
      console.error("Delete error:", error);
      toast({ 
        title: "Error", 
        description: "Failed to delete time entry",
        variant: "destructive"
      });
      setShowDeleteDialog(false);
      setEntryToDelete(null);
    }
  });

  const handleDeleteTimeEntry = (entryId: string) => {
    setEntryToDelete(entryId);
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (entryToDelete) {
      deleteTimeMutation.mutate(entryToDelete);
    }
  };

  const cancelDelete = () => {
    setShowDeleteDialog(false);
    setEntryToDelete(null);
  };

  // Handle hide/unhide toggle for tasks
  const handleHideToggle = async (task: TaskWithTodo, isHidden: boolean = false) => {
    try {
      if (isHidden) {
        // Unhide the task
        unhideTaskMutation.mutate(task.id!);
      } else {
        // Hide the task
        hideTaskMutation.mutate(task.id!);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to toggle task visibility. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle hide/unhide toggle for task groups
  const handleGroupHideToggle = async (groupName: string, isHidden: boolean = false) => {
    try {
      if (isHidden) {
        // Unhide the group
        const newHiddenGroups = new Set(hiddenGroups);
        newHiddenGroups.delete(groupName);
        setHiddenGroups(newHiddenGroups);
        toast({
          title: "Group Unhidden",
          description: `Task group "${groupName}" is now visible.`,
        });
      } else {
        // Hide the group
        const newHiddenGroups = new Set(hiddenGroups);
        newHiddenGroups.add(groupName);
        setHiddenGroups(newHiddenGroups);
        toast({
          title: "Group Hidden",
          description: `Task group "${groupName}" has been hidden from your view.`,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to toggle group visibility. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Edit time entry functions
  const handleEditTimeEntry = (entry: any) => {
    setEditingTimeEntryId(entry.id);
    setEditTimeEntryData({
      hours: entry.hours || 0,
      description: entry.description || '',
      activity: entry.activity || '',
      group: entry.group || ''
    });
  };

  const cancelEditTimeEntry = () => {
    setEditingTimeEntryId(null);
    setEditTimeEntryData({
      hours: 0,
      description: '',
      activity: '',
      group: ''
    });
  };

  // Update time entry mutation
  const updateTimeEntryMutation = useMutation({
    mutationFn: async (data: { id: string; hours: number; description: string; activity: string; group: string }) => {
      const response = await apiRequest('PATCH', `/api/time-entries/${data.id}`, {
        hours: data.hours,
        description: data.description,
        activity: data.activity,
        group: data.group
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Updated!",
        description: "Time entry updated successfully!"
      });
      // CRITICAL: Cascade invalidation for time entry changes
      invalidationHelpers.invalidateAfterTimeEntryChange(queryClient);
      cancelEditTimeEntry();
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update time entry. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Download Excel template
  const handleDownloadTemplate = async () => {
    try {
      window.open('/api/tasks/template', '_blank');
      toast({
        title: "Template Downloaded",
        description: "Excel template downloaded successfully. Fill it with tasks and upload.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download template. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Bulk upload mutation
  const bulkUploadMutation = useMutation({
    mutationFn: ({ excelData, employeeId }: { excelData: string; employeeId: string }) => 
      apiRequest("POST", "/api/tasks/bulk-upload", { excelData, employeeId }),
    onSuccess: (result: any) => {
      // CRITICAL: Cascade invalidation for bulk task operations
      invalidationHelpers.invalidateAfterTaskChange(queryClient);
      setIsUploadModalOpen(false);
      toast({
        title: "Bulk Upload Success",
        description: `Successfully created ${result.created} tasks${result.errors > 0 ? ` with ${result.errors} errors` : ''}.`,
      });
      if (result.errors > 0) {
        console.warn('Upload errors:', result.errorDetails);
      }
    },
    onError: () => {
      toast({
        title: "Upload Failed",
        description: "Failed to upload tasks. Please check your Excel file and try again.",
        variant: "destructive",
      });
    },
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await apiRequest('DELETE', `/api/admin/users/${userId}`);
      return response;
    },
    onSuccess: () => {
      toast({ 
        title: "User Deleted", 
        description: "User has been successfully removed from the system." 
      });
      // CRITICAL: Cascade invalidation for employee changes
      invalidationHelpers.invalidateAfterEmployeeChange(queryClient);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: "Failed to delete user. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Profile photo upload mutations
  const profilePhotoUploadMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/profile/upload-photo/url');
      return await response.json();
    },
    onSuccess: (data) => {
      // Store the entire upload parameters object
      setProfilePhotoUploadParams(data);
    },
    onError: (error: any) => {
      toast({
        title: "Upload Error",
        description: "Failed to prepare photo upload. Please try again.",
        variant: "destructive"
      });
    }
  });

  const completePhotoUploadMutation = useMutation({
    mutationFn: async (uploadUrl: string) => {
      const response = await apiRequest('POST', '/api/profile/upload-photo', { uploadUrl });
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Photo Updated",
        description: "Profile photo has been updated successfully."
      });
      setShowProfileModal(false);
      setProfilePhotoUploadParams(null);
      // Refresh employee data to show new photo
      invalidationHelpers.invalidateAfterEmployeeChange(queryClient);
    },
    onError: (error: any) => {
      toast({
        title: "Upload Error", 
        description: "Failed to save profile photo. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      toast({
        title: "Invalid File",
        description: "Please upload an Excel file (.xlsx or .xls).",
        variant: "destructive",
      });
      return;
    }

    // Get current employee ID
    if (!currentEmployee?.id) {
      toast({
        title: "Error", 
        description: "Please select an employee first.",
        variant: "destructive",
      });
      return;
    }

    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = e.target?.result as ArrayBuffer;
        const base64 = btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(data))));
        bulkUploadMutation.mutate({ excelData: base64, employeeId: currentEmployee.id });
      };
      reader.readAsArrayBuffer(file);
    } catch (error) {
      toast({
        title: "File Error",
        description: "Failed to read the file. Please try again.",
        variant: "destructive",
      });
    }

    // Reset file input
    event.target.value = '';
  };

  const saveEditTimeEntry = () => {
    if (editingTimeEntryId && editTimeEntryData.hours > 0 && editTimeEntryData.description.trim()) {
      updateTimeEntryMutation.mutate({
        id: editingTimeEntryId,
        ...editTimeEntryData
      });
    }
  };

  const handleSubmitTime = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const hours = quickHours || parseInt(timeHours);
    const description = selectedActivity || timeDescription.trim();
    const employeeId = currentEmployee?.id;
    if (description && hours > 0 && employeeId) {
      // Try to find matching task to link the time entry
      const matchingTask = tasks?.find(task => getTaskDisplayName(task) === description);
      
      submitTimeMutation.mutate({
        description: description,
        hours: hours,
        employeeId: employeeId,
        taskId: matchingTask?.id, // Link to task if found
        date: format(selectedDate || new Date(), 'yyyy-MM-dd')
      });
      // Reset form
      setSelectedActivity("");
      setQuickHours(0);
      setTimeDescription("");
      setTimeHours("");
    }
  };


  const handleQuickEntry = (activity: string, hours: number) => {
    setSelectedActivity(activity);
    setQuickHours(hours);
    const employeeId = currentEmployee?.id;
    if (employeeId) {
      // Find matching task to link the time entry
      const matchingTask = tasks?.find(task => getTaskDisplayName(task) === activity);
      
      submitTimeMutation.mutate({
        description: activity,
        hours: hours,
        employeeId: employeeId,
        taskId: matchingTask?.id, // Link to task if found
        date: format(selectedDate || new Date(), 'yyyy-MM-dd')
      });
    }
  };

  const handleTaskTimeUpdate = (taskId: string, hours: number) => {
    setTaskTimeUpdates(prev => ({
      ...prev,
      [taskId]: hours
    }));
  };

  const handleSubmitTaskTime = (task: TaskWithTodo) => {
    const hours = taskTimeUpdates[task.id!];
    const employeeId = currentEmployee?.id;
    if (hours && hours > 0 && employeeId) {
      submitTimeMutation.mutate({
        description: `Worked on: ${getTaskDisplayName(task)}`,
        hours: hours,
        employeeId: employeeId,
        taskId: task.id,
        date: format(selectedDate || new Date(), 'yyyy-MM-dd')
      });
      // Clear the input after submission
      setTaskTimeUpdates(prev => {
        const updated = { ...prev };
        delete updated[task.id!];
        return updated;
      });
    }
  };

  const handleLogin = async () => {
    if (employeeId.trim()) {
      try {
        // Admin access requires separate secure authentication
        if (employeeId.trim() === "6304079325") {
          toast({
            title: "Admin Access Required",
            description: "Please contact system administrator for admin portal access.",
            variant: "default",
          });
          return;
        }

        // Phone number login no longer supported - redirect to proper login
        toast({
          title: "Authentication Required",
          description: "Please login with your username and password through the secure login portal.",
          variant: "default",
        });
        return;
      } catch (error) {
        toast({ 
          title: "Login Failed", 
          description: "Network error. Please try again.",
          variant: "destructive" 
        });
      }
    }
  };

  const handleLogout = async () => {
    try {
      // Call the proper logout function that destroys server session
      await logout();
      
      // Clear TanStack Query cache to remove all cached authenticated data
      queryClient.clear();
      
      // Clear local component state
      setSelectedEmployee("");
      setEmployeeId("");
      
      // Show success message
      toast({ title: "Logged out", description: "See you next time!" });
      
      // Navigate to login (the auth context should handle this automatically)
    } catch (error) {
      console.error('Logout error:', error);
      // Still clear local state even if server logout fails
      setSelectedEmployee("");
      setEmployeeId("");
      queryClient.clear();
      toast({ title: "Logged out", description: "Session cleared locally." });
    }
  };

  // Get activities from user's actual tasks only
  const getActivities = () => {
    // Get task titles from user's actual tasks/todos
    const taskActivities = tasks?.map(task => getTaskDisplayName(task)) || [];
    
    return taskActivities;
  };

  const availableActivities = getActivities();

  // Calculate current streak for productivity tracking
  const streak = 0; // Simplified - removed complex streak calculation


  const quickHourOptions = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6];

  // Chart data processing functions with beautiful animations
  const processProductivityData = () => {
    if (!allTimeEntries || !allTimeEntries.length) return [];
    
    const last7Days = eachDayOfInterval({
      start: subDays(new Date(), 6),
      end: new Date()
    });
    
    return last7Days.map(day => {
      const dayEntries = allTimeEntries.filter(entry => {
        if (!entry.date) return false;
        const entryDate = typeof entry.date === 'string' ? parseISO(entry.date) : entry.date;
        return isSameDay(entryDate, day);
      });
      const totalHours = dayEntries.reduce((sum, entry) => sum + entry.hours, 0);
      
      return {
        day: format(day, 'EEE'),
        date: format(day, 'MMM dd'),
        hours: Math.round(totalHours * 10) / 10,
        entries: dayEntries.length,
        isToday: isSameDay(day, new Date())
      };
    });
  };

  const processTaskStatusData = () => {
    if (!tasks || !tasks.length) return [];
    
    const statusCounts = tasks.reduce((acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const colors = {
      pending: '#fbbf24', // Amber
      'in_progress': '#3b82f6', // Blue  
      completed: '#22c55e' // Green
    };
    
    return Object.entries(statusCounts).map(([status, count]) => ({
      name: status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
      value: count,
      color: colors[status as keyof typeof colors] || '#64748b'
    }));
  };

  const processTeamProductivityData = () => {
    if (!allTimeEntries || !allTimeEntries.length) return [];
    
    const employeeStats = allTimeEntries.reduce((acc, entry: any) => {
      const empName = entry.employeeName || 'Unknown';
      if (!acc[empName]) {
        acc[empName] = { name: empName, hours: 0, tasks: 0 };
      }
      acc[empName].hours += entry.hours;
      acc[empName].tasks += 1;
      return acc;
    }, {} as Record<string, { name: string; hours: number; tasks: number }>);
    
    return Object.values(employeeStats)
      .sort((a: any, b: any) => b.hours - a.hours)
      .map((emp: any) => ({
        ...emp,
        hours: Math.round(emp.hours * 10) / 10
      }));
  };

  const chartData = {
    productivity: processProductivityData(),
    taskStatus: processTaskStatusData(),
    teamStats: processTeamProductivityData()
  };

  // Beautiful animated chart components with 3D effects
  const ProductivityChart = () => {
    if (!allTimeEntries || allTimeEntries.length === 0) {
      return <SkeletonChart />;
    }
    
    return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="bg-white dark:bg-gray-800 rounded-xl p-6"
      style={{
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1), 0 8px 16px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        transform: 'translateZ(0)', // Hardware acceleration
      }}
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-gradient-to-br from-blue-100 to-green-100 dark:from-blue-900 dark:to-green-800 rounded-lg"
             style={{ boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)' }}>
          <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400 icon-hover" />
        </div>
        <h3 className="text-xl font-bold text-gray-800 dark:text-white">7-Day Productivity Trend</h3>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData.productivity}>
            <defs>
              <linearGradient id="productivityGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} />
            <XAxis 
              dataKey="day" 
              stroke="#64748b" 
              fontSize={12}
              style={{ fontWeight: '500' }}
            />
            <YAxis 
              stroke="#64748b" 
              fontSize={12}
              style={{ fontWeight: '500' }}
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: 'none',
                borderRadius: '12px',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
                color: '#1f2937'
              }}
              labelStyle={{ color: '#374151', fontWeight: '600' }}
            />
            <Area
              type="monotone"
              dataKey="hours"
              stroke="#3b82f6"
              strokeWidth={3}
              fill="url(#productivityGradient)"
              activeDot={{ 
                r: 6, 
                fill: '#22c55e',
                stroke: '#ffffff',
                strokeWidth: 3,
                style: { filter: 'drop-shadow(0 4px 8px rgba(34, 197, 94, 0.4))' }
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
    );
  };

  const TaskStatusChart = () => {
    if (!tasks || tasks.length === 0) {
      return <SkeletonChart />;
    }
    
    return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="bg-white dark:bg-gray-800 rounded-xl p-6"
      style={{
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1), 0 8px 16px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        transform: 'translateZ(0)',
      }}
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-gradient-to-br from-green-100 to-blue-100 dark:from-green-900 dark:to-blue-800 rounded-lg"
             style={{ boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)' }}>
          <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 icon-hover" />
        </div>
        <h3 className="text-xl font-bold text-gray-800 dark:text-white">Task Status Distribution</h3>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData.taskStatus}
              cx="50%"
              cy="50%"
              outerRadius={80}
              innerRadius={40}
              paddingAngle={5}
              dataKey="value"
              style={{ filter: 'drop-shadow(0 8px 16px rgba(0, 0, 0, 0.1))' }}
            >
              {chartData.taskStatus.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: 'none',
                borderRadius: '12px',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
                color: '#1f2937'
              }}
            />
            <Legend
              wrapperStyle={{ color: '#64748b', fontWeight: '500' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
    );
  };

  const TeamPerformanceChart = () => (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="bg-white dark:bg-gray-800 rounded-xl p-6"
      style={{
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1), 0 8px 16px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        transform: 'translateZ(0)',
      }}
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-gradient-to-br from-purple-100 to-blue-100 dark:from-purple-900 dark:to-blue-800 rounded-lg"
             style={{ boxShadow: '0 4px 12px rgba(147, 51, 234, 0.3)' }}>
          <Users className="h-5 w-5 text-purple-600 dark:text-purple-400 icon-hover" />
        </div>
        <h3 className="text-xl font-bold text-gray-800 dark:text-white">Team Performance</h3>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData.teamStats}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} />
            <XAxis 
              dataKey="name" 
              stroke="#64748b" 
              fontSize={12}
              style={{ fontWeight: '500' }}
            />
            <YAxis 
              stroke="#64748b" 
              fontSize={12}
              style={{ fontWeight: '500' }}
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: 'none',
                borderRadius: '12px',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
                color: '#1f2937'
              }}
            />
            <Bar 
              dataKey="hours" 
              radius={[8, 8, 0, 0]}
              style={{ filter: 'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.1))' }}
            >
              {chartData.teamStats.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={`url(#barGradient${index})`}
                />
              ))}
            </Bar>
            <defs>
              {chartData.teamStats.map((_, index) => (
                <linearGradient key={index} id={`barGradient${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.9}/>
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0.6}/>
                </linearGradient>
              ))}
            </defs>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );

  // Animated Progress Bar Components with 3D effects
  const AnimatedProgressBar = ({ 
    value, 
    max, 
    label, 
    color = 'blue', 
    showPercentage = true,
    height = 'h-3',
    showGoal = false 
  }: {
    value: number;
    max: number;
    label: string;
    color?: string;
    showPercentage?: boolean;
    height?: string;
    showGoal?: boolean;
  }) => {
    const percentage = Math.min((value / max) * 100, 100);
    const isGoalReached = value >= max;
    
    const colorClasses = {
      blue: 'from-blue-400 to-blue-600',
      green: 'from-green-400 to-green-600', 
      red: 'from-red-400 to-red-600',
      purple: 'from-purple-400 to-purple-600',
      orange: 'from-orange-400 to-orange-600'
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-2"
      >
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
          {showPercentage && (
            <span className="text-sm font-bold text-gray-800 dark:text-gray-200">
              {showGoal ? `${value}/${max}` : `${Math.round(percentage)}%`}
            </span>
          )}
        </div>
        <div className={`w-full bg-gray-200 dark:bg-gray-700 rounded-full ${height} overflow-hidden`}
             style={{
               boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)',
               transform: 'translateZ(0)'
             }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className={`${height} bg-gradient-to-r ${colorClasses[color as keyof typeof colorClasses] || colorClasses.blue} rounded-full relative overflow-hidden`}
            style={{
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.3)',
              filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1))'
            }}
          >
            {/* Shimmer effect */}
            <motion.div
              animate={{
                x: ['-100%', '100%']
              }}
              transition={{
                repeat: Infinity,
                duration: 2,
                ease: "linear"
              }}
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              style={{ width: '50%' }}
            />
            {/* Work progress indicator */}
            {isGoalReached && (
              <motion.div
                animate={{
                  opacity: [0.5, 1, 0.5]
                }}
                transition={{
                  repeat: Infinity,
                  duration: 1.5
                }}
                className="absolute inset-0 bg-white/20 rounded-full"
              />
            )}
          </motion.div>
        </div>
        {isGoalReached && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="flex items-center gap-1 text-green-600 dark:text-green-400"
          >
            <Star className="h-4 w-4" />
            <span className="text-xs font-bold">Goal Achieved!</span>
          </motion.div>
        )}
      </motion.div>
    );
  };



  // Beautiful Skeleton Loaders with Brand Colors
  const SkeletonCard = ({ className = "" }) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`bg-white dark:bg-gray-800 rounded-xl p-6 ${className}`}
      style={{
        boxShadow: '0 15px 35px rgba(0, 0, 0, 0.1), 0 5px 15px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        transform: 'translateZ(0)'
      }}
    >
      <div className="animate-pulse">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg"
               style={{
                 background: 'linear-gradient(45deg, #e3f2fd, #bbdefb, #90caf9)',
                 backgroundSize: '400% 400%',
                 animation: 'skeletonShimmer 2s ease-in-out infinite'
               }} />
          <div className="space-y-2 flex-1">
            <div className="h-4 rounded"
                 style={{
                   background: 'linear-gradient(45deg, #e8f5e8, #c8e6c9, #a5d6a7)',
                   backgroundSize: '400% 400%',
                   animation: 'skeletonShimmer 2s ease-in-out infinite'
                 }} />
            <div className="h-3 rounded w-2/3"
                 style={{
                   background: 'linear-gradient(45deg, #fff3e0, #ffcc02, #ffb74d)',
                   backgroundSize: '400% 400%',
                   animation: 'skeletonShimmer 2s ease-in-out infinite'
                 }} />
          </div>
        </div>
        <div className="space-y-3">
          <div className="h-3 rounded"
               style={{
                 background: 'linear-gradient(45deg, #e3f2fd, #bbdefb, #90caf9)',
                 backgroundSize: '400% 400%',
                 animation: 'skeletonShimmer 2s ease-in-out infinite'
               }} />
          <div className="h-3 rounded w-4/5"
               style={{
                 background: 'linear-gradient(45deg, #e8f5e8, #c8e6c9, #a5d6a7)',
                 backgroundSize: '400% 400%',
                 animation: 'skeletonShimmer 2s ease-in-out infinite'
               }} />
        </div>
      </div>
    </motion.div>
  );

  const SkeletonChart = ({ className = "" }) => (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className={`bg-white dark:bg-gray-800 rounded-xl p-6 ${className}`}
      style={{
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1), 0 8px 16px rgba(0, 0, 0, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        transform: 'translateZ(0)'
      }}
    >
      <div className="animate-pulse">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg"
               style={{
                 background: 'linear-gradient(45deg, #e3f2fd, #bbdefb, #90caf9)',
                 backgroundSize: '400% 400%',
                 animation: 'skeletonShimmer 2s ease-in-out infinite'
               }} />
          <div className="h-6 rounded w-1/2"
               style={{
                 background: 'linear-gradient(45deg, #e8f5e8, #c8e6c9, #a5d6a7)',
                 backgroundSize: '400% 400%',
                 animation: 'skeletonShimmer 2s ease-in-out infinite'
               }} />
        </div>
        <div className="h-64 rounded-lg"
             style={{
               background: 'linear-gradient(45deg, #f3e5f5, #e1bee7, #ce93d8)',
               backgroundSize: '400% 400%',
               animation: 'skeletonShimmer 2s ease-in-out infinite'
             }} />
      </div>
    </motion.div>
  );

  const SkeletonMetric = ({ className = "" }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`rounded-xl p-6 ${className}`}
      style={{
        background: 'linear-gradient(45deg, #e3f2fd, #bbdefb, #90caf9)',
        backgroundSize: '400% 400%',
        animation: 'skeletonShimmer 2s ease-in-out infinite',
        boxShadow: '0 12px 30px rgba(59, 130, 246, 0.15), 0 4px 8px rgba(0, 0, 0, 0.08)',
        transform: 'translateZ(0)'
      }}
    >
      <div className="animate-pulse">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-4 bg-blue-300 rounded w-24"></div>
            <div className="h-8 bg-blue-200 rounded w-16"></div>
          </div>
          <div className="w-8 h-8 bg-blue-300 rounded"></div>
        </div>
      </div>
    </motion.div>
  );


  const handleSubmitTask = async (e: React.FormEvent) => {
    e.preventDefault();
    // For employee mode, use the current employee ID, for manager mode, use selected employee
    const employeeId = currentEmployee?.id;
    if (taskTitle.trim() && taskGroup.trim() && employeeId) {
      try {
        if (editingTaskId) {
          // Update existing task
          const response = await fetch(`/api/tasks/${editingTaskId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: taskTitle.trim(),
              description: taskDescription.trim() || undefined,
              taskGroup: taskGroup.trim(),
              subGroup: subGroup.trim() || undefined,
              subSubGroup: subSubGroup.trim() || undefined,
            })
          });
          
          if (!response.ok) {
            throw new Error('Failed to update task');
          }
          
          queryClient.invalidateQueries({ queryKey: ['api', 'tasks'] });
          
          toast({ 
            title: "Task Updated! ✅", 
            description: "Your task has been successfully updated" 
          });
        } else {
          // Create new task
          submitTaskMutation.mutate({
            title: taskTitle.trim(),
            description: taskDescription.trim(),
            taskGroup: taskGroup.trim(),
            subGroup: subGroup.trim() || undefined,
            subSubGroup: subSubGroup.trim() || undefined,
            employeeId: employeeId,
            status: "active"
          });
        }
        
        // Reset form after successful operation
        setTaskTitle("");
        setTaskDescription("");
        setTaskGroup("");
        setSubGroup("");
        setSubSubGroup("");
        setEditingTaskId(null);
        
      } catch (error) {
        console.error('Error with task:', error);
        toast({ 
          title: "Error", 
          description: editingTaskId ? "Failed to update task" : "Failed to create task",
          variant: "destructive" 
        });
      }
    }
  };

  // Calculate monthly total hours (current month only)
  const currentMonth = new Date();
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  
  const monthlyTotal = timeEntries?.reduce((sum, entry) => {
    const entryDate = entry.date ? new Date(entry.date) : (entry.createdAt ? new Date(entry.createdAt) : new Date());
    const isInCurrentMonth = isWithinInterval(entryDate, { start: monthStart, end: monthEnd });
    return isInCurrentMonth ? sum + entry.hours : sum;
  }, 0) || 0;
  
  // Also keep today's total for other uses
  const todayTotal = timeEntries?.reduce((sum, entry) => {
    const entryDate = entry.date ? new Date(entry.date) : (entry.createdAt ? new Date(entry.createdAt) : new Date());
    const isToday = format(entryDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
    return isToday ? sum + entry.hours : sum;
  }, 0) || 0;

  const totalTasks = tasks?.length || 0;

  // Show login screen if not logged in
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-md" data-testid="employee-login-card">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold">Welcome to yourCFO</CardTitle>
            <p className="text-muted-foreground">Partnering your growth through smart time tracking!</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="employeeId">Your Phone Number</Label>
              <Input
                id="employeeId"
                placeholder="e.g., +1234567890"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                data-testid="input-employee-id"
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
              />
            </div>
            <Button 
              onClick={handleLogin}
              className="w-full" 
              disabled={!employeeId.trim()}
              data-testid="button-employee-login"
            >
              Get Started
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  const renderMainContent = () => (
    <div 
      className="min-h-screen"
      style={{
        background: 'linear-gradient(135deg, #f8fafc 0%, #e8f5e8 25%, #f0f8ff 50%, #e6f3ff 75%, #f8fafc 100%)',
        minHeight: '100vh'
      }}
    >
      {/* ProfileModal removed - was just a placeholder */}
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-2xl"
           style={{
             boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
           }}>
        <div className="w-full px-6 py-3">
          <div className="flex items-center justify-between gap-6">
            {/* Left side - Profile section */}
            {isLoggedIn && currentEmployee && (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <motion.button
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowProfileModal(true)}
                    className="relative w-12 h-12 rounded-full overflow-hidden border-2 transition-all duration-300"
                    style={{
                      borderColor: '#1e40af',
                      boxShadow: '0 6px 20px rgba(30, 64, 175, 0.3), 0 3px 8px rgba(0, 0, 0, 0.1)'
                    }}
                    data-testid="profile-button"
                  >
                    {currentEmployee?.profilePhoto ? (
                      <img
                        src={`/api/profile/photo/${currentEmployee.id}`}
                        alt="Profile"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          console.error('Profile photo failed to load for employee:', currentEmployee.id);
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                          const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm" style={{backgroundColor: '#1e40af', display: currentEmployee?.profilePhoto ? 'none' : 'flex'}}>
                      {currentEmployee?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                  </motion.button>
                  
                  {/* User Info */}
                  <div className="flex flex-col">
                    <span className="text-sm font-bold" style={{color: '#1e40af'}}>
                      {currentEmployee?.name || "Employee"}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Center - App Title */}
            <div className="flex flex-col justify-center text-center">
              <h1 className="text-2xl font-black tracking-tight" data-testid="app-title">
                <span style={{color: 'hsl(var(--brand-blue))'}}>your</span><span style={{color: 'hsl(var(--brand-red))'}}>CFO</span>
              </h1>
              <p className="text-xs" style={{color: 'hsl(var(--brand-green))'}} data-testid="text-tagline">
                partnering your growth
              </p>
            </div>
            
            {/* Right side - Logout button */}
            {isLoggedIn && (
              <Button
                onClick={handleLogout}
                variant="outline"
                size="sm"
                className="flex items-center gap-2 px-4 py-2 border rounded-lg transition-all"
                style={{
                  color: '#dc2626',
                  borderColor: '#dc2626',
                  backgroundColor: 'transparent'
                }}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4" style={{color: '#dc2626'}} />
                <span className="text-sm font-medium whitespace-nowrap">Logout</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Work progress section */}

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <Tabs defaultValue="dailyTasks" className="w-full">
          <div className="w-full bg-white rounded-lg border border-slate-200 p-4 lg:p-6 mb-6">
            <TabsList className="w-full grid grid-cols-2 md:grid-cols-4 gap-2 h-auto md:h-14 p-1 bg-slate-50 rounded-lg border border-slate-200">
            {/* Employee tabs */}
                <TabsTrigger value="dailyTasks" data-testid="tab-daily-tasks" className="flex items-center justify-center gap-1 md:gap-2 text-slate-700 data-[state=active]:text-blue-700 data-[state=active]:bg-white data-[state=active]:border-blue-200 data-[state=active]:border-2 data-[state=active]:shadow-sm rounded-md transition-all py-2 md:py-3 px-2">
                  <CheckSquare className="h-4 w-4" style={{color: 'hsl(var(--brand-blue))'}} />
                  <span className="font-medium text-xs md:text-sm">My Tasks</span>
                </TabsTrigger>
                <TabsTrigger value="personalTodos" data-testid="tab-personal-todos" className="flex items-center justify-center gap-1 md:gap-2 text-slate-700 data-[state=active]:text-green-700 data-[state=active]:bg-white data-[state=active]:border-green-200 data-[state=active]:border-2 data-[state=active]:shadow-sm rounded-md transition-all py-2 md:py-3 px-2">
                  <Plus className="h-4 w-4" style={{color: 'hsl(var(--brand-green))'}} />
                  <span className="font-medium text-xs md:text-sm">Add Todos</span>
                </TabsTrigger>
                <TabsTrigger value="calendar" data-testid="tab-calendar" className="flex items-center justify-center gap-1 md:gap-2 text-slate-700 data-[state=active]:text-blue-700 data-[state=active]:bg-white data-[state=active]:border-blue-200 data-[state=active]:border-2 data-[state=active]:shadow-sm rounded-md transition-all py-2 md:py-3 px-2">
                  <Calendar className="h-4 w-4" style={{color: 'hsl(var(--brand-blue))'}} />
                  <span className="font-medium text-xs md:text-sm">My Calendar</span>
                </TabsTrigger>
                <TabsTrigger value="teamProgress" data-testid="tab-team-progress" className="flex items-center justify-center gap-1 md:gap-2 text-slate-700 data-[state=active]:text-red-700 data-[state=active]:bg-white data-[state=active]:border-red-200 data-[state=active]:border-2 data-[state=active]:shadow-sm rounded-md transition-all py-2 md:py-3 px-2">
                  <Users className="h-4 w-4" style={{color: 'hsl(var(--brand-red))'}} />
                  <span className="font-medium text-xs md:text-sm">Team Progress</span>
                </TabsTrigger>
            </TabsList>
          </div>

          {/* My Tasks Summary Tab */}
          <TabsContent value="dailyTasks" className="mt-0">
            {/* Employee Dashboard - Show monthly cumulative hours */}
            {isLoggedIn && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 mb-6">
                <Card className="lg:col-span-2 bg-white border border-blue-100 shadow-sm hover:shadow-md transition-shadow"
                      data-testid="card-monthly-hours">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                    <CardTitle className="text-lg font-semibold text-slate-800">Monthly Hours ({format(currentMonth, 'MMMM yyyy')})</CardTitle>
                    <TrendingUp className="h-5 w-5" style={{color: 'hsl(var(--brand-blue))'}} />
                  </CardHeader>
                  <CardContent>
                    <motion.div 
                      className="flex items-center gap-2 mb-2"
                      whileHover={{ scale: 1.02 }}
                    >
                      <motion.div 
                        className="text-2xl font-bold" 
                        data-testid="monthly-hours"
                        animate={{
                          color: monthlyTotal >= 184 ? ["#059669", "#10b981", "#059669"] : "#374151",
                          textShadow: monthlyTotal >= 184 ? ["0 0 10px rgba(16, 185, 129, 0.8)", "0 0 20px rgba(16, 185, 129, 0.4)", "0 0 10px rgba(16, 185, 129, 0.8)"] : "none"
                        }}
                        transition={{ repeat: monthlyTotal >= 184 ? Infinity : 0, duration: 2 }}
                      >
                        {monthlyTotal.toFixed(1)}h
                      </motion.div>
                      <div className="text-lg text-muted-foreground">total</div>
                      {monthlyTotal >= 184 && (
                        <motion.div
                          initial={{ scale: 0, rotate: -180 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ type: "spring", duration: 0.6 }}
                        >
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        </motion.div>
                      )}
                    </motion.div>

                    {/* Animated Progress Bar */}
                    <motion.div className="mb-3">
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>Monthly Progress</span>
                        <span>{Math.min(100, Math.round((monthlyTotal / 184) * 100))}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <motion.div
                          className="h-3 rounded-full"
                          style={{backgroundColor: 'hsl(var(--brand-blue))'}}
                          initial={{ width: "0%" }}
                          animate={{ 
                            width: `${Math.min(100, (monthlyTotal / 184) * 100)}%`,
                            boxShadow: monthlyTotal >= 184 ? "0 0 15px rgba(139, 92, 246, 0.7)" : "none"
                          }}
                          transition={{ duration: 1, ease: "easeOut" }}
                        />
                      </div>
                      {monthlyTotal >= 184 ? (
                        <p 
                          className="text-sm font-medium mt-2"
                          style={{color: 'hsl(var(--brand-green))'}}
                        >
                          Monthly goal achieved! Excellent progress!
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground mt-1">
                          {(184 - monthlyTotal).toFixed(1)}h to reach monthly goal of 184h
                        </p>
                      )}
                    </motion.div>
                    
                    {/* Today's Progress */}
                    <div className="mt-4">
                      <div className="text-sm font-medium text-muted-foreground text-center mb-2">Today's Progress</div>
                      <div className="text-2xl font-bold text-center mb-3" style={{color: 'hsl(var(--brand-green))'}}>{todayTotal.toFixed(1)}h</div>
                      
                      {/* Daily Progress Bar */}
                      <motion.div className="mb-3">
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                          <span>Daily Goal</span>
                          <span>{Math.min(100, Math.round((todayTotal / 8) * 100))}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                          <motion.div
                            className="h-3 rounded-full"
                            style={{
                              backgroundColor: 'hsl(var(--brand-green))',
                              boxShadow: '0 2px 8px rgba(124, 179, 66, 0.4)'
                            }}
                            initial={{ width: 0 }}
                            animate={{ 
                              width: `${Math.min((todayTotal / 8) * 100, 100)}%`,
                              boxShadow: todayTotal >= 8 
                                ? ['0 2px 8px rgba(34, 197, 94, 0.4)', '0 4px 16px rgba(34, 197, 94, 0.6)', '0 2px 8px rgba(34, 197, 94, 0.4)']
                                : '0 2px 8px rgba(34, 197, 94, 0.4)'
                            }}
                            transition={{ 
                              width: { duration: 1.2, ease: "easeOut" },
                              boxShadow: { repeat: todayTotal >= 8 ? Infinity : 0, duration: 2 }
                            }}
                          />
                        </div>
                      </motion.div>

                      <div className="text-center">
                        {todayTotal >= 8 && (
                          <p className="text-xs text-green-600 mt-1 flex items-center justify-center gap-1">
                            <CheckCircle className="h-3 w-3" /> Daily goal achieved!
                          </p>
                        )}
                        {todayTotal >= 4 && todayTotal < 8 && (
                          <p className="text-xs text-yellow-600 mt-1">
                            {(8 - todayTotal).toFixed(1)}h to reach daily goal of 8h
                          </p>
                        )}
                        {todayTotal < 4 && (
                          <p className="text-xs text-gray-500 mt-1">
                            {(8 - todayTotal).toFixed(1)}h to reach daily goal of 8h
                          </p>
                        )}
                      </div>
                    </div>
                    
                  </CardContent>
                </Card>

              </div>
            )}

            {/* Hours by Activity Analysis */}
            {isLoggedIn && (
              <Card className="w-full bg-white border border-blue-100 shadow-sm hover:shadow-md transition-shadow"
                    data-testid="card-hours-by-activity">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-xl font-semibold text-slate-800">
                    <BarChart3 className="h-6 w-6" style={{color: 'hsl(var(--brand-blue))'}} />
                    Hours by Activity
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">See detailed breakdown of time spent on each activity</p>
                </CardHeader>
                <CardContent>
                  {/* Month Selection */}
                  <div className="mb-4">
                    <Label htmlFor="activity-month" className="text-sm font-medium">Select Month</Label>
                    <Input
                      id="activity-month"
                      type="month"
                      value={exportMonth}
                      onChange={(e) => setExportMonth(e.target.value)}
                      className="mt-1 w-48"
                      data-testid="activity-month-selector"
                    />
                  </div>

                  {/* Hierarchical Activity Breakdown */}
                  <div className="space-y-3">
                    {(() => {
                      // Filter entries for selected month
                      const filteredEntries = timeEntries?.filter(entry => {
                        const entryDate = entry.date ? new Date(entry.date) : new Date(entry.createdAt!);
                        const entryMonth = format(entryDate, 'yyyy-MM');
                        return entryMonth === exportMonth;
                      }) || [];

                      // Use ALL tasks for matching, not just linked ones (since many entries have null taskId)
                      const monthlyTasks = tasks || [];

                      const totalMonthHours = filteredEntries.reduce((sum, entry) => sum + entry.hours, 0);

                      if (filteredEntries.length === 0) {
                        return (
                          <div className="text-center py-8">
                            <BarChart3 className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                            <p className="text-muted-foreground">No time entries for {format(new Date(exportMonth + '-01'), 'MMMM yyyy')}</p>
                            <p className="text-xs text-muted-foreground mt-1">Start logging time to see your activity breakdown</p>
                          </div>
                        );
                      }

                      // Breadcrumb Navigation
                      const breadcrumbs = [];
                      if (!activitySelectedGroup) {
                        breadcrumbs.push("Groups");
                      } else {
                        breadcrumbs.push("Groups");
                        breadcrumbs.push(activitySelectedGroup);
                        if (activitySelectedSubGroup) {
                          breadcrumbs.push(activitySelectedSubGroup);
                          breadcrumbs.push("Activities");
                        } else if (activitySelectedGroup) {
                          breadcrumbs.push("Subgroups & Activities");
                        }
                      }

                      // Navigation breadcrumb with perfect theme alignment
                      const renderBreadcrumb = () => (
                        <div className="flex items-center gap-3 mb-6 p-4 bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-900/50 dark:to-blue-900/20 rounded-xl border border-slate-200 dark:border-slate-700"
                             style={{ boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)' }}>
                          <nav className="flex items-center gap-3 flex-1">
                            <button
                              onClick={() => {
                                setActivitySelectedGroup(null);
                                setActivitySelectedSubGroup(null);
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-500 transition-all text-sm font-medium shadow-sm"
                              data-testid="breadcrumb-groups"
                            >
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              Groups
                            </button>
                            {activitySelectedGroup && (
                              <>
                                <ChevronRight className="h-4 w-4 text-slate-400" />
                                <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-500 transition-all text-sm font-medium shadow-sm">
                                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                  {activitySelectedGroup}
                                </div>
                              </>
                            )}
                          </nav>
                        </div>
                      );

                      // GROUP LEVEL VIEW
                      if (!activitySelectedGroup) {
                        const groupData = filteredEntries.reduce((groups, entry) => {
                          // Find associated task for group info - EXACT same logic as Quick entries
                          let relatedTask = monthlyTasks.find(task => task.id === entry.taskId);
                          
                          // If no task found by taskId, try to match by description/title
                          if (!relatedTask && entry.description) {
                            relatedTask = monthlyTasks.find(task => 
                              getTaskDisplayName(task)?.toLowerCase() === entry.description?.toLowerCase()
                            );
                          }
                          
                          const group = relatedTask?.taskGroup || 'Unassigned Time Entries';
                          
                          if (!groups[group]) {
                            groups[group] = {
                              totalHours: 0,
                              entries: [],
                              subgroups: new Set()
                            };
                          }
                          groups[group].totalHours += entry.hours;
                          groups[group].entries.push(entry);
                          
                          if (relatedTask?.subGroup) {
                            groups[group].subgroups.add(relatedTask.subGroup);
                          }
                          
                          return groups;
                        }, {} as Record<string, { totalHours: number; entries: typeof filteredEntries; subgroups: Set<string> }>);

                        const sortedGroups = Object.entries(groupData)
                          .sort(([, a], [, b]) => b.totalHours - a.totalHours);

                        return (
                          <>
                            {renderBreadcrumb()}
                            
                            {/* Summary Header */}
                            <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-4 mb-4">
                              <div className="flex items-center justify-between">
                                <div>
                                  <h4 className="font-semibold text-gray-800 dark:text-white">
                                    {format(new Date(exportMonth + '-01'), 'MMMM yyyy')} Groups
                                  </h4>
                                  <p className="text-sm text-gray-600 dark:text-gray-300">
                                    {sortedGroups.length} different groups • Click to drill down
                                  </p>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="text-right">
                                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                                      {totalMonthHours.toFixed(1)}h
                                    </div>
                                    <p className="text-xs text-gray-500">Total Hours</p>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Group List */}
                            <div className="space-y-3">
                              {sortedGroups.map(([group, data], index) => {
                                const percentage = totalMonthHours > 0 ? (data.totalHours / totalMonthHours) * 100 : 0;
                                const isTopGroup = index < 3;
                                
                                return (
                                  <div 
                                    key={group} 
                                    onClick={() => setActivitySelectedGroup(group)}
                                    className={`border rounded-lg p-4 transition-all hover:scale-[1.02] hover:-translate-y-1 cursor-pointer ${
                                      isTopGroup ? 'bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border-yellow-200 dark:border-yellow-700' : ''
                                    }`}
                                    style={{
                                      boxShadow: isTopGroup ? '0 8px 20px rgba(255, 193, 7, 0.1)' : '0 4px 12px rgba(0, 0, 0, 0.05)'
                                    }}>
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center gap-2">
                                        {isTopGroup && <Star className="h-4 w-4 text-blue-500" />}
                                        <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                                        <h5 className="font-medium text-sm">{group}</h5>
                                        <ChevronRight className="h-4 w-4 text-gray-400" />
                                      </div>
                                      <div className="text-right">
                                        <div className="font-bold text-lg">{data.totalHours.toFixed(1)}h</div>
                                        <div className="text-xs text-muted-foreground">{percentage.toFixed(1)}%</div>
                                      </div>
                                    </div>
                                    
                                    {/* Progress Bar */}
                                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-2">
                                      <div 
                                        className={`h-2 rounded-full transition-all ${
                                          isTopGroup 
                                            ? 'bg-gradient-to-r from-yellow-400 to-orange-500' 
                                            : 'bg-gradient-to-r from-blue-400 to-purple-500'
                                        }`}
                                        style={{ width: `${percentage}%` }}
                                      ></div>
                                    </div>
                                    
                                    {/* Group Details */}
                                    <div className="text-xs text-muted-foreground">
                                      {data.entries.length} {data.entries.length === 1 ? 'entry' : 'entries'} • 
                                      {data.subgroups.size > 0 ? ` ${data.subgroups.size} subgroups • ` : ' '}
                                      Avg: {(data.totalHours / data.entries.length).toFixed(1)}h per session
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        );
                      }

                      // SKIP SUBGROUP LEVEL - Go directly to activities
                      if (activitySelectedGroup && !activitySelectedSubGroup) {
                        const groupEntries = filteredEntries.filter(entry => {
                          let relatedTask = monthlyTasks.find(task => task.id === entry.taskId);
                          
                          // If no task found by taskId, try to match by description/title
                          if (!relatedTask && entry.description) {
                            relatedTask = monthlyTasks.find(task => 
                              getTaskDisplayName(task)?.toLowerCase() === entry.description?.toLowerCase()
                            );
                          }
                          
                          const group = relatedTask?.taskGroup || 'Unassigned Time Entries';
                          return group === activitySelectedGroup;
                        });

                        // Go directly to activities, skip subgroup level
                        const activityData = groupEntries.reduce((activities, entry) => {
                          const activity = entry.description || 'Untitled Activity';
                          
                          if (!activities[activity]) {
                            activities[activity] = {
                              totalHours: 0,
                              entries: []
                            };
                          }
                          activities[activity].totalHours += entry.hours;
                          activities[activity].entries.push(entry);
                          
                          return activities;
                        }, {} as Record<string, { totalHours: number; entries: typeof filteredEntries }>);

                        const sortedActivities = Object.entries(activityData)
                          .sort(([, a], [, b]) => b.totalHours - a.totalHours);

                        const groupTotalHours = groupEntries.reduce((sum, entry) => sum + entry.hours, 0);

                        return (
                          <>
                            {renderBreadcrumb()}
                            
                            {/* Activity Summary Header */}
                            <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-4 mb-4">
                              <div className="flex items-center justify-between">
                                <div>
                                  <h4 className="font-semibold text-gray-800 dark:text-white">
                                    {activitySelectedGroup} Activities
                                  </h4>
                                  <p className="text-sm text-gray-600 dark:text-gray-300">
                                    {sortedActivities.length} individual activities
                                  </p>
                                </div>
                                <div className="text-right">
                                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                                    {groupTotalHours.toFixed(1)}h
                                  </div>
                                  <p className="text-xs text-gray-500">Group Total</p>
                                </div>
                              </div>
                            </div>

                            {/* Activity List */}
                            <div className="space-y-3">
                              {sortedActivities.map(([activity, data], index) => {
                                const percentage = groupTotalHours > 0 ? (data.totalHours / groupTotalHours) * 100 : 0;
                                const isTopActivity = index < 3;
                                
                                return (
                                  <div 
                                    key={activity} 
                                    className={`border rounded-lg p-4 transition-all hover:scale-[1.02] hover:-translate-y-1 ${
                                      isTopActivity ? 'bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border-purple-200 dark:border-purple-700' : ''
                                    }`}
                                    style={{
                                      boxShadow: isTopActivity ? '0 8px 20px rgba(147, 51, 234, 0.1)' : '0 4px 12px rgba(0, 0, 0, 0.05)'
                                    }}>
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center gap-2">
                                        {isTopActivity && <Star className="h-4 w-4 text-blue-500" />}
                                        <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                                        <h5 className="font-medium text-sm">{activity}</h5>
                                      </div>
                                      <div className="text-right">
                                        <div className="font-bold text-lg">{data.totalHours.toFixed(1)}h</div>
                                        <div className="text-xs text-muted-foreground">{percentage.toFixed(1)}%</div>
                                      </div>
                                    </div>
                                    
                                    {/* Progress Bar */}
                                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-2">
                                      <div 
                                        className={`h-2 rounded-full transition-all ${
                                          isTopActivity 
                                            ? 'bg-gradient-to-r from-purple-400 to-pink-500' 
                                            : 'bg-gradient-to-r from-purple-300 to-pink-400'
                                        }`}
                                        style={{ width: `${percentage}%` }}
                                      ></div>
                                    </div>
                                    
                                    {/* Activity Details */}
                                    <div className="text-xs text-muted-foreground">
                                      {data.entries.length} {data.entries.length === 1 ? 'entry' : 'entries'} • 
                                      Avg: {(data.totalHours / data.entries.length).toFixed(1)}h per session
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        );
                      }

                      // ACTIVITY LEVEL VIEW
                      if (activitySelectedGroup && activitySelectedSubGroup) {
                        const subgroupEntries = filteredEntries.filter(entry => {
                          let relatedTask = monthlyTasks.find(task => task.id === entry.taskId);
                          
                          // If no task found by taskId, try to match by description/title
                          if (!relatedTask && entry.description) {
                            relatedTask = monthlyTasks.find(task => 
                              getTaskDisplayName(task)?.toLowerCase() === entry.description?.toLowerCase()
                            );
                          }
                          
                          const group = relatedTask?.taskGroup || 'Unassigned Time Entries';
                          const subgroup = relatedTask?.subGroup || 'Direct Activities';
                          return group === activitySelectedGroup && subgroup === activitySelectedSubGroup;
                        });

                        const activityData = subgroupEntries.reduce((activities, entry) => {
                          const activity = entry.description || 'Untitled Activity';
                          
                          if (!activities[activity]) {
                            activities[activity] = {
                              totalHours: 0,
                              entries: []
                            };
                          }
                          activities[activity].totalHours += entry.hours;
                          activities[activity].entries.push(entry);
                          
                          return activities;
                        }, {} as Record<string, { totalHours: number; entries: typeof filteredEntries }>);

                        const sortedActivities = Object.entries(activityData)
                          .sort(([, a], [, b]) => b.totalHours - a.totalHours);

                        const subgroupTotalHours = subgroupEntries.reduce((sum, entry) => sum + entry.hours, 0);

                        return (
                          <>
                            {renderBreadcrumb()}
                            
                            {/* Activity Summary Header */}
                            <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-4 mb-4">
                              <div className="flex items-center justify-between">
                                <div>
                                  <h4 className="font-semibold text-gray-800 dark:text-white">
                                    {activitySelectedSubGroup} Activities
                                  </h4>
                                  <p className="text-sm text-gray-600 dark:text-gray-300">
                                    {sortedActivities.length} individual activities in {activitySelectedGroup}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                                    {subgroupTotalHours.toFixed(1)}h
                                  </div>
                                  <p className="text-xs text-gray-500">Subgroup Total</p>
                                </div>
                              </div>
                            </div>

                            {/* Activity List */}
                            <div className="space-y-3">
                              {sortedActivities.map(([activity, data], index) => {
                                const percentage = subgroupTotalHours > 0 ? (data.totalHours / subgroupTotalHours) * 100 : 0;
                                const isTopActivity = index < 3;
                                
                                return (
                                  <div 
                                    key={activity} 
                                    className={`border rounded-lg p-4 transition-all hover:scale-[1.02] hover:-translate-y-1 ${
                                      isTopActivity ? 'bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border-purple-200 dark:border-purple-700' : ''
                                    }`}
                                    style={{
                                      boxShadow: isTopActivity ? '0 8px 20px rgba(147, 51, 234, 0.1)' : '0 4px 12px rgba(0, 0, 0, 0.05)'
                                    }}>
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center gap-2">
                                        {isTopActivity && <Star className="h-4 w-4 text-blue-500" />}
                                        <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                                        <h5 className="font-medium text-sm">{activity}</h5>
                                      </div>
                                      <div className="text-right">
                                        <div className="font-bold text-lg">{data.totalHours.toFixed(1)}h</div>
                                        <div className="text-xs text-muted-foreground">{percentage.toFixed(1)}%</div>
                                      </div>
                                    </div>
                                    
                                    {/* Progress Bar */}
                                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-2">
                                      <div 
                                        className={`h-2 rounded-full transition-all ${
                                          isTopActivity 
                                            ? 'bg-gradient-to-r from-purple-400 to-pink-500' 
                                            : 'bg-gradient-to-r from-purple-300 to-pink-400'
                                        }`}
                                        style={{ width: `${percentage}%` }}
                                      ></div>
                                    </div>
                                    
                                    {/* Activity Details */}
                                    <div className="text-xs text-muted-foreground">
                                      {data.entries.length} {data.entries.length === 1 ? 'entry' : 'entries'} • 
                                      Avg: {(data.totalHours / data.entries.length).toFixed(1)}h per session
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        );
                      }

                      return null;
                    })()}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Download Reports Section */}
            <Card className="lg:col-span-1 xl:col-span-1 bg-white border border-green-100 shadow-sm hover:shadow-md transition-shadow"
                  data-testid="card-export-reports"
                  style={{
                    transform: 'translateZ(0)'
                  }}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="h-5 w-5 icon-hover" />
                  Export Reports
                </CardTitle>
                <p className="text-sm text-muted-foreground">Let EMC Buddy! prepare your productivity reports ✨</p>
              </CardHeader>
              <CardContent>
                {/* Month Selection */}
                <div className="mb-4">
                  <Label htmlFor="export-month" className="text-sm font-medium">Select Month</Label>
                  <Input
                    id="export-month"
                    type="month"
                    value={exportMonth}
                    onChange={(e) => setExportMonth(e.target.value)}
                    className="mt-1 w-48"
                    data-testid="month-selector"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="text-sm font-medium">Time Tracking Report</div>
                    <div className="text-xs text-muted-foreground">
                      {(() => {
                        // Filter entries for selected month
                        const filteredEntries = timeEntries?.filter(entry => {
                          const entryDate = entry.date ? new Date(entry.date) : new Date(entry.createdAt!);
                          const entryMonth = format(entryDate, 'yyyy-MM');
                          return entryMonth === exportMonth;
                        }) || [];
                        const totalHours = filteredEntries.reduce((sum, entry) => sum + entry.hours, 0);
                        return `${filteredEntries.length} entries • ${totalHours.toFixed(1)} total hours`;
                      })()}
                    </div>
                  </div>
                  <Button
                    onClick={async () => {
                      if (!timeEntries || timeEntries.length === 0) {
                        toast({
                          title: "No Data",
                          description: "You don't have any time entries to export yet.",
                          variant: "destructive"
                        });
                        return;
                      }

                      try {
                        // Use the Professional Monthly KRA Report from server
                        const [year, month] = exportMonth.split('-');
                        
                        // Build query parameters for KRA Monthly Report
                        const params = new URLSearchParams({
                          year: year,
                          month: month
                        });
                        
                        // Create download link for the Professional Monthly KRA Report
                        const downloadUrl = `/api/reports/kra-monthly?${params.toString()}`;
                        const link = document.createElement('a');
                        link.href = downloadUrl;
                        link.download = `KRA_Performance_Report_${format(new Date(exportMonth + '-01'), 'MMMM_yyyy')}.xlsx`;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);

                        toast({
                          title: "Professional KRA Report Ready! 🏆",
                          description: `Monthly KRA Report generated with Executive Summary, Detailed Breakdown, and Activity Analysis for ${format(new Date(exportMonth + '-01'), 'MMMM yyyy')}. Perfect for management review!`,
                        });
                      } catch (error) {
                        console.error('Export error:', error);
                        toast({
                          title: "Export Error",
                          description: "Failed to generate Professional KRA Report. Please try again.",
                          variant: "destructive"
                        });
                      }
                    }}
                    data-testid="download-excel-report"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download Excel
                  </Button>
                </div>
              </CardContent>
            </Card>

          </TabsContent>

          {/* Add Todos Tab - Add and edit todos */}
          <TabsContent value="personalTodos" className="mt-0">
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-2 gap-6">
              {/* Bulk Upload Actions */}
              <Card 
                className="bg-white border border-green-100 shadow-sm hover:shadow-md transition-shadow"
                data-testid="card-bulk-actions"
              >
                <CardHeader className="border-b border-green-100 bg-gradient-to-r from-green-50 to-emerald-50">
                  <CardTitle className="text-primary flex items-center text-xl font-semibold">
                    <Upload className="h-6 w-6 mr-3" />
                    Bulk Upload Tasks
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-2">
                    Upload multiple tasks at once using an Excel file to save time and ensure consistency
                  </p>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  {/* Step-by-step guide */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-sm text-slate-700">Quick Start Guide:</h4>
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">1</div>
                        <div>
                          <p className="text-sm font-medium">Download the template</p>
                          <p className="text-xs text-muted-foreground">Get the properly formatted Excel file</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">2</div>
                        <div>
                          <p className="text-sm font-medium">Fill in your tasks</p>
                          <p className="text-xs text-muted-foreground">Add groups, titles, and descriptions</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">3</div>
                        <div>
                          <p className="text-sm font-medium">Upload and import</p>
                          <p className="text-xs text-muted-foreground">All tasks will be added instantly</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="space-y-3">
                    <Button 
                      onClick={handleDownloadTemplate} 
                      variant="outline"
                      className="w-full border-primary text-primary hover:bg-primary hover:text-white h-12"
                      data-testid="button-download-template-main"
                    >
                      <Download className="h-5 w-5 mr-2" />
                      Download Excel Template
                    </Button>
                    
                    <Button 
                      onClick={() => setIsUploadModalOpen(true)} 
                      className="w-full bg-primary hover:bg-primary/90 text-white h-12"
                      data-testid="button-bulk-upload-main"
                    >
                      <Upload className="h-5 w-5 mr-2" />
                      Upload Excel File
                    </Button>
                  </div>

                  {/* Benefits section */}
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h5 className="font-medium text-sm text-green-800 mb-2">Why Use Bulk Upload?</h5>
                    <ul className="space-y-1 text-xs text-green-700">
                      <li className="flex items-center gap-2">
                        <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                        Save time when adding many tasks
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                        Ensure consistent formatting
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                        Easy to organize by groups
                      </li>
                    </ul>
                  </div>
                </CardContent>
              </Card>

              {/* Add/Edit Todo Form */}
              <Card 
                className="bg-white border border-green-100 shadow-sm hover:shadow-md transition-shadow"
                data-testid="card-add-todo"
                style={{
                  transform: 'translateZ(0)',
                }}
              >
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                    <div className="flex flex-col">
                      <CardTitle className="flex items-center gap-2 whitespace-nowrap">
                        {editingTaskId ? <Settings className="h-5 w-5 icon-hover" /> : <Plus className="h-5 w-5 icon-hover" />}
                        {editingTaskId ? 'Edit Todo' : 'Add New Todo'}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {editingTaskId ? 'Update your existing task' : 'Create new tasks to work on'}
                      </p>
                    </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Add New Todo Form */}
                <form onSubmit={handleSubmitTask} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="task-group">Group *</Label>
                      <Input
                        id="task-group"
                        placeholder="e.g., Finance, Marketing, Development"
                        value={taskGroup}
                        onChange={(e) => setTaskGroup(e.target.value)}
                        data-testid="input-task-group"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="sub-group">Subgroup</Label>
                      <Input
                        id="sub-group"
                        placeholder="e.g., Accounting, Content, Frontend"
                        value={subGroup}
                        onChange={(e) => setSubGroup(e.target.value)}
                        data-testid="input-sub-group"
                      />
                    </div>
                  </div>
                  {subGroup && (
                    <div>
                      <Label htmlFor="sub-sub-group">Sub-subgroup</Label>
                      <Input
                        id="sub-sub-group"
                        placeholder="e.g., Invoicing, Social Media, Components"
                        value={subSubGroup}
                        onChange={(e) => setSubSubGroup(e.target.value)}
                        data-testid="input-sub-sub-group"
                      />
                    </div>
                  )}
                  <div>
                    <Label htmlFor="todo-title">Todo Title</Label>
                    <Input
                      id="todo-title"
                      placeholder="e.g., Review client emails, Update documentation"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      data-testid="input-todo-title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="todo-description">Description (Optional)</Label>
                    <Textarea
                      id="todo-description"
                      placeholder="Add details about this todo..."
                      value={taskDescription}
                      onChange={(e) => setTaskDescription(e.target.value)}
                      data-testid="input-todo-description"
                      rows={2}
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button 
                      type="submit" 
                      disabled={submitTaskMutation.isPending || !taskTitle.trim() || !taskGroup.trim()}
                      className="flex-1"
                      data-testid="button-add-todo"
                    >
                      {editingTaskId ? (
                        <>
                          <Settings className="h-4 w-4 mr-2" />
                          {submitTaskMutation.isPending ? (
                            <div className="flex items-center space-x-2">
                              <AnimatedLoader type="spinner" size="sm" />
                              <span>Updating...</span>
                            </div>
                          ) : "Update Todo"}
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4 mr-2" />
                          {submitTaskMutation.isPending ? (
                            <div className="flex items-center space-x-2">
                              <AnimatedLoader type="spinner" size="sm" />
                              <span>Adding...</span>
                            </div>
                          ) : "Add Todo"}
                        </>
                      )}
                    </Button>
                    {editingTaskId && (
                      <Button 
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setTaskTitle("");
                          setTaskDescription("");
                          setTaskGroup("");
                          setSubGroup("");
                          setSubSubGroup("");
                          setEditingTaskId(null);
                        }}
                        data-testid="button-cancel-edit"
                      >
                        <X className="h-4 w-4 mr-2" />
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            </div>

            {/* Existing Todos List for Editing - Full width below the grid */}
            {tasks && tasks.length > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <CheckSquare className="h-5 w-5" />
                      Your Existing Todos
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowHiddenTasks(!showHiddenTasks)}
                        className="flex items-center gap-2"
                        data-testid="button-toggle-hidden-tasks"
                      >
                        {showHiddenTasks ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        {showHiddenTasks ? 'Hide Hidden Tasks' : 'Show Hidden Tasks'}
                      </Button>
                      {hiddenGroups.size > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowHiddenGroups(!showHiddenGroups)}
                          className="flex items-center gap-2"
                          data-testid="button-toggle-hidden-groups"
                        >
                          {showHiddenGroups ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          {showHiddenGroups ? 'Hide Hidden Groups' : 'Show Hidden Groups'}
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Click on any todo to edit it
                    {showHiddenTasks && hiddenTasks && hiddenTasks.length > 0 && 
                      ` • ${hiddenTasks.length} hidden task${hiddenTasks.length === 1 ? '' : 's'} found`
                    }
                    {showHiddenGroups && hiddenGroups.size > 0 && 
                      ` • ${hiddenGroups.size} hidden group${hiddenGroups.size === 1 ? '' : 's'} found`
                    }
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <>
                      {Object.entries(
                        tasks.reduce((groups, task) => {
                          const group = task.taskGroup || 'Uncategorized';
                          if (!groups[group]) {
                            groups[group] = [];
                          }
                          groups[group].push(task);
                          return groups;
                        }, {} as Record<string, typeof tasks>)
                      ).filter(([groupName]) => !hiddenGroups.has(groupName)).map(([groupName, groupTasks]) => (
                      <div key={groupName} className="border rounded-lg overflow-hidden">
                        <div className="bg-gray-50 dark:bg-gray-800 px-4 py-3 border-b">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium text-sm flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-primary"></div>
                              {groupName}
                            </h4>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="text-xs">
                                {groupTasks.length} task{groupTasks.length !== 1 ? 's' : ''}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleGroupHideToggle(groupName, false);
                                }}
                                title={`Hide entire "${groupName}" group`}
                                data-testid={`button-hide-group-${groupName.replace(/\s+/g, '-').toLowerCase()}`}
                              >
                                <EyeOff className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                        
                        <div className="divide-y">
                          {groupTasks.map((task) => {
                            const isFavorite = favoriteTaskIds.has(task.id!);
                            return (
                              <div 
                                key={task.id} 
                                className={`flex items-center justify-between p-3 cursor-pointer transition-all ${
                                  editingTaskId === task.id 
                                    ? 'bg-primary/10 border-l-4 border-l-primary' 
                                    : isFavorite
                                    ? 'bg-yellow-50 dark:bg-yellow-900/20 border-l-2 border-l-yellow-400 hover:bg-yellow-100 dark:hover:bg-yellow-900/30'
                                    : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                                }`}
                                onClick={() => {
                                  setTaskTitle(getTaskDisplayName(task));
                                  setTaskDescription(getTaskDisplayDescription(task));
                                  setTaskGroup(task.taskGroup || "");
                                  setSubGroup(task.subGroup || "");
                                  setSubSubGroup(task.subSubGroup || "");
                                  setEditingTaskId(task.id!);
                                }}
                                data-testid={`todo-item-${task.id}`}
                              >
                                <div className="flex items-center gap-3 flex-1">
                                  <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
                                    task.status === 'completed' ? 'bg-green-500' :
                                    task.status === 'in_progress' ? 'bg-yellow-500' : 'bg-gray-400'
                                  }`} />
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                      <h5 className="font-medium text-sm">{getTaskDisplayName(task)}</h5>
                                      {isFavorite && (
                                        <Heart className="h-3 w-3 text-yellow-500 fill-yellow-500" data-testid={`favorite-indicator-${task.id}`} />
                                      )}
                                    </div>
                                    {(task.subGroup || task.subSubGroup) && (
                                      <p className="text-xs text-muted-foreground">
                                        {task.subGroup && `${task.subGroup}`}
                                        {task.subSubGroup && ` → ${task.subSubGroup}`}
                                      </p>
                                    )}
                                    {getTaskDisplayDescription(task) && (
                                      <p className="text-xs text-muted-foreground mt-1">{getTaskDisplayDescription(task)}</p>
                                    )}
                                  </div>
                                </div>
                                
                                <div className="flex items-center gap-2">
                                  {/* Favorite Button */}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className={`h-6 w-6 p-0 transition-colors ${
                                      isFavorite 
                                        ? 'text-yellow-500 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20' 
                                        : 'text-gray-400 hover:text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
                                    }`}
                                    onClick={(e) => toggleFavorite(task.id!, e)}
                                    disabled={addFavoriteMutation.isPending || removeFavoriteMutation.isPending}
                                    data-testid={`button-favorite-${task.id}`}
                                  >
                                    {(addFavoriteMutation.isPending || removeFavoriteMutation.isPending) ? (
                                      <div className="animate-spin h-3 w-3 border border-current border-t-transparent rounded-full" />
                                    ) : (
                                      <Heart className={`h-3 w-3 ${isFavorite ? 'fill-current' : ''}`} />
                                    )}
                                  </Button>
                                  
                                  <Badge 
                                    variant={
                                      task.status === 'completed' ? 'default' :
                                      task.status === 'in_progress' ? 'secondary' : 'outline'
                                    }
                                    className="text-xs"
                                  >
                                    {task.status === 'completed' ? 'Done' :
                                     task.status === 'in_progress' ? 'In Progress' : 'Pending'}
                                  </Badge>
                                  {editingTaskId === task.id ? (
                                    <div className="text-xs text-primary font-medium">Editing</div>
                                  ) : (
                                    <div className="flex items-center gap-1">
                                      <Settings className="h-4 w-4 text-muted-foreground" />
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0 text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleHideToggle(task);
                                        }}
                                        disabled={hideTaskMutation.isPending || unhideTaskMutation.isPending}
                                        data-testid={`button-hide-toggle-task-${task.id}`}
                                        title="Hide task from your view"
                                      >
                                        {hideTaskMutation.isPending || unhideTaskMutation.isPending ? (
                                          <AnimatedLoader type="spinner" size="sm" color="rgb(107, 114, 128)" />
                                        ) : (
                                          <EyeOff className="h-3 w-3" />
                                        )}
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      ))}

                      {/* Hidden Tasks - Show when toggle is enabled */}
                      {showHiddenTasks && hiddenTasks && hiddenTasks.length > 0 && (
                        <div className="border-t-2 border-dashed border-gray-300 pt-4 mt-6">
                          <div className="mb-4 flex items-center gap-2">
                            <EyeOff className="h-4 w-4 text-muted-foreground" />
                            <h4 className="font-medium text-sm text-muted-foreground">Hidden Tasks</h4>
                            <Badge variant="secondary" className="text-xs">
                              {hiddenTasks.length} hidden
                            </Badge>
                          </div>
                          
                          {Object.entries(
                            hiddenTasks.reduce((groups, task) => {
                              const group = task.taskGroup || 'Uncategorized';
                              if (!groups[group]) {
                                groups[group] = [];
                              }
                              groups[group].push(task);
                              return groups;
                            }, {} as Record<string, typeof hiddenTasks>)
                          ).map(([groupName, groupTasks]) => (
                            <div key={`hidden-${groupName}`} className="border rounded-lg overflow-hidden mb-4 opacity-60">
                              <div className="bg-gray-100 dark:bg-gray-700 px-4 py-3 border-b">
                                <div className="flex items-center justify-between">
                                  <h4 className="font-medium text-sm flex items-center gap-2 text-muted-foreground">
                                    <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                                    {groupName} (Hidden)
                                  </h4>
                                  <Badge variant="outline" className="text-xs">
                                    {groupTasks.length} task{groupTasks.length !== 1 ? 's' : ''}
                                  </Badge>
                                </div>
                              </div>
                              
                              <div className="divide-y">
                                {groupTasks.map((task) => (
                                  <div 
                                    key={`hidden-${task.id}`} 
                                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50"
                                  >
                                    <div className="flex items-center gap-3 flex-1">
                                      <div className="w-3 h-3 rounded-full flex-shrink-0 bg-gray-300 dark:bg-gray-600" />
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                          <h5 className="font-medium text-sm text-muted-foreground line-through">
                                            {getTaskDisplayName(task)}
                                          </h5>
                                        </div>
                                        {(task.subGroup || task.subSubGroup) && (
                                          <p className="text-xs text-muted-foreground">
                                            {task.subGroup && `${task.subGroup}`}
                                            {task.subSubGroup && ` → ${task.subSubGroup}`}
                                          </p>
                                        )}
                                        {getTaskDisplayDescription(task) && (
                                          <p className="text-xs text-muted-foreground mt-1">{getTaskDisplayDescription(task)}</p>
                                        )}
                                      </div>
                                    </div>
                                    
                                    <div className="flex items-center gap-2">
                                      <Badge variant="outline" className="text-xs">
                                        Hidden
                                      </Badge>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleHideToggle(task, true); // true indicates this is an unhide operation
                                        }}
                                        disabled={hideTaskMutation.isPending || unhideTaskMutation.isPending}
                                        data-testid={`button-unhide-task-${task.id}`}
                                        title="Unhide task to show in your view"
                                      >
                                        {hideTaskMutation.isPending || unhideTaskMutation.isPending ? (
                                          <AnimatedLoader type="spinner" size="sm" color="rgb(107, 114, 128)" />
                                        ) : (
                                          <Eye className="h-3 w-3" />
                                        )}
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Hidden Groups - Show when toggle is enabled */}
                      {showHiddenGroups && hiddenGroups.size > 0 && (
                        <div className="border-t-2 border-dashed border-red-300 pt-4 mt-6">
                          <div className="mb-4 flex items-center gap-2">
                            <EyeOff className="h-4 w-4 text-muted-foreground" />
                            <h4 className="font-medium text-sm text-muted-foreground">Hidden Groups</h4>
                            <Badge variant="secondary" className="text-xs">
                              {hiddenGroups.size} hidden
                            </Badge>
                          </div>
                          
                          {Array.from(hiddenGroups).map((groupName) => {
                            const groupTasks = tasks?.filter(task => (task.taskGroup || 'Uncategorized') === groupName) || [];
                            return (
                              <div key={`hidden-group-${groupName}`} className="border rounded-lg overflow-hidden mb-4 opacity-60">
                                <div className="bg-red-50 dark:bg-red-900/20 px-4 py-3 border-b border-red-200 dark:border-red-800">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium text-sm flex items-center gap-2 text-muted-foreground">
                                      <div className="w-2 h-2 rounded-full bg-red-400"></div>
                                      {groupName} (Hidden Group)
                                    </h4>
                                    <div className="flex items-center gap-2">
                                      <Badge variant="outline" className="text-xs text-red-600 dark:text-red-400">
                                        {groupTasks.length} task{groupTasks.length !== 1 ? 's' : ''}
                                      </Badge>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleGroupHideToggle(groupName, true); // true indicates this is an unhide operation
                                        }}
                                        title={`Unhide "${groupName}" group`}
                                        data-testid={`button-unhide-group-${groupName.replace(/\s+/g, '-').toLowerCase()}`}
                                      >
                                        <Eye className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                                
                                <div className="bg-red-25 dark:bg-red-950/30 px-4 py-2">
                                  <p className="text-xs text-muted-foreground">
                                    This entire group is hidden. Click the eye button above to unhide all {groupTasks.length} task{groupTasks.length !== 1 ? 's' : ''} in this group.
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* All Available Tasks Management Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListTodo className="h-5 w-5 text-blue-500" />
                  Manage Tasks
                </CardTitle>
                <p className="text-sm text-muted-foreground">Hide, favorite, and organize your tasks</p>
              </CardHeader>
              <CardContent>
                {(() => {
                  // Use department tasks for shared selection, individual tasks as fallback
                  const baseTasks = hasAdminAccess 
                    ? (tasks || []) 
                    : (departmentTasks && departmentTasks.length > 0) 
                      ? departmentTasks 
                      : (tasks || []);
                  
                  // Show all tasks including hidden ones for management
                  const allAvailableTasks = baseTasks || [];
                  
                  if (tasksLoading || departmentTasksLoading) {
                    return (
                      <div className="space-y-3">
                        {[1, 2, 3, 4, 5].map((index) => (
                          <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex-1 space-y-2">
                              <SkeletonLoader className="h-4 w-3/4" />
                              <div className="flex gap-2">
                                <SkeletonLoader className="h-5 w-16" />
                                <SkeletonLoader className="h-5 w-20" />
                              </div>
                            </div>
                            <div className="flex gap-2 ml-4">
                              <SkeletonLoader className="h-8 w-8" />
                              <SkeletonLoader className="h-8 w-8" />
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  }

                  if (!allAvailableTasks.length) {
                    return (
                      <div className="text-center py-8">
                        <ListTodo className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                        <p className="text-sm text-muted-foreground mb-2">No tasks available</p>
                        <p className="text-xs text-muted-foreground">
                          Tasks will appear here when created by admins or assigned to you
                        </p>
                      </div>
                    );
                  }

                  // Group tasks by their taskGroup
                  const groupedTasks = allAvailableTasks.reduce((groups, task) => {
                    const group = task.taskGroup || 'Uncategorized';
                    if (!groups[group]) {
                      groups[group] = [];
                    }
                    groups[group].push(task);
                    return groups;
                  }, {} as Record<string, typeof allAvailableTasks>);

                  return (
                    <div className="space-y-4">
                      {Object.entries(groupedTasks).map(([groupName, groupTasks]) => {
                        const isGroupHidden = hiddenGroups.has(groupName);
                        const visibleTasks = groupTasks.filter(task => !hiddenTasks?.has(task.id!));
                        const hiddenTasksInGroup = groupTasks.filter(task => hiddenTasks?.has(task.id!));
                        
                        return (
                          <div key={groupName} className="border rounded-lg overflow-hidden">
                            {/* Group Header */}
                            <div className={`px-4 py-3 border-b flex items-center justify-between ${
                              isGroupHidden 
                                ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' 
                                : 'bg-gray-50 dark:bg-gray-800'
                            }`}>
                              <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full ${
                                  isGroupHidden ? 'bg-red-400' : 'bg-blue-400'
                                }`}></div>
                                <h4 className="font-medium text-sm">{groupName}</h4>
                                <Badge variant="outline" className="text-xs">
                                  {groupTasks.length} task{groupTasks.length !== 1 ? 's' : ''}
                                </Badge>
                                {isGroupHidden && (
                                  <Badge variant="outline" className="text-xs text-red-600 dark:text-red-400">
                                    Hidden Group
                                  </Badge>
                                )}
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                className={`h-6 w-6 p-0 ${
                                  isGroupHidden 
                                    ? 'text-green-600 hover:text-green-700 hover:bg-green-50' 
                                    : 'text-red-600 hover:text-red-700 hover:bg-red-50'
                                }`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleGroupHideToggle(groupName, isGroupHidden);
                                }}
                                title={isGroupHidden ? `Unhide "${groupName}" group` : `Hide "${groupName}" group`}
                                data-testid={`button-${isGroupHidden ? 'unhide' : 'hide'}-group-${groupName.replace(/\s+/g, '-').toLowerCase()}`}
                              >
                                {isGroupHidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                              </Button>
                            </div>
                            
                            {/* Group Tasks */}
                            <div className="space-y-1 p-2">
                              {/* Visible Tasks */}
                              {visibleTasks.map((task) => (
                                <div key={task.id} className="flex items-center justify-between p-2 border rounded hover-elevate">
                                  <div className="flex-1 min-w-0">
                                    <h5 className="font-medium text-sm truncate">{getTaskDisplayName(task)}</h5>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Badge variant="secondary" className="text-xs">
                                        {getTaskEstimatedHours(task)}h estimated
                                      </Badge>
                                      {task.subGroup && (
                                        <Badge variant="outline" className="text-xs">
                                          {task.subGroup}
                                        </Badge>
                                      )}
                                      {favoriteTaskIds.has(task.id!) && (
                                        <Badge variant="outline" className="text-xs text-yellow-600">
                                          ⭐ Favorite
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 ml-4">
                                    {/* Favorite Button */}
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className={`h-6 w-6 p-0 transition-colors ${
                                        favoriteTaskIds.has(task.id!) 
                                          ? 'text-yellow-500 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20' 
                                          : 'text-gray-400 hover:text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
                                      }`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleFavorite(task.id!);
                                      }}
                                      disabled={addFavoriteMutation.isPending || removeFavoriteMutation.isPending}
                                      data-testid={`button-favorite-${task.id}`}
                                    >
                                      {(addFavoriteMutation.isPending || removeFavoriteMutation.isPending) ? (
                                        <div className="animate-spin h-3 w-3 border border-current border-t-transparent rounded-full" />
                                      ) : (
                                        <Star className={`h-3 w-3 ${favoriteTaskIds.has(task.id!) ? 'fill-current' : ''}`} />
                                      )}
                                    </Button>
                                    
                                    {/* Hide Button */}
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 w-6 p-0 text-gray-600 hover:text-red-600 hover:bg-red-50"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleHideToggle(task, false); // false indicates this is a hide operation
                                      }}
                                      disabled={hideTaskMutation.isPending || unhideTaskMutation.isPending}
                                      data-testid={`button-hide-task-${task.id}`}
                                      title="Hide this task from your view"
                                    >
                                      {hideTaskMutation.isPending || unhideTaskMutation.isPending ? (
                                        <AnimatedLoader type="spinner" size="sm" color="rgb(107, 114, 128)" />
                                      ) : (
                                        <EyeOff className="h-3 w-3" />
                                      )}
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              
                              {/* Hidden Tasks in Group */}
                              {hiddenTasksInGroup.length > 0 && (
                                <div className="border-t border-dashed border-red-300 pt-2 mt-2">
                                  <div className="text-xs text-muted-foreground mb-2 flex items-center gap-2">
                                    <EyeOff className="h-3 w-3" />
                                    {hiddenTasksInGroup.length} hidden task{hiddenTasksInGroup.length !== 1 ? 's' : ''} in this group
                                  </div>
                                  {hiddenTasksInGroup.map((task) => (
                                    <div key={task.id} className="flex items-center justify-between p-2 border rounded opacity-60 bg-red-50 dark:bg-red-900/20">
                                      <div className="flex-1 min-w-0">
                                        <h5 className="font-medium text-sm truncate text-muted-foreground">{getTaskDisplayName(task)}</h5>
                                        <Badge variant="outline" className="text-xs text-red-600 dark:text-red-400 mt-1">
                                          Hidden
                                        </Badge>
                                      </div>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleHideToggle(task, true); // true indicates this is an unhide operation
                                        }}
                                        disabled={hideTaskMutation.isPending || unhideTaskMutation.isPending}
                                        data-testid={`button-unhide-task-${task.id}`}
                                        title="Unhide task to show in your view"
                                      >
                                        <Eye className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </CardContent>
            </Card>

            {/* Favorite Tasks Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-yellow-500" />
                  Favorite Tasks
                </CardTitle>
                <p className="text-sm text-muted-foreground">Quick access to your most-used tasks</p>
              </CardHeader>
              <CardContent>
                {favoritesLoading || (favoriteTaskIds.size > 0 && tasksLoading) ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1 space-y-2">
                          <SkeletonLoader className="h-4 w-3/4" />
                          <div className="flex gap-2">
                            <SkeletonLoader className="h-5 w-16" />
                            <SkeletonLoader className="h-5 w-20" />
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <SkeletonLoader className="h-8 w-10" />
                          <SkeletonLoader className="h-8 w-10" />
                          <SkeletonLoader className="h-8 w-10" />
                          <SkeletonLoader className="h-8 w-10" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : favoriteTaskIds.size === 0 ? (
                  <div className="text-center py-8">
                    <Star className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                    <p className="text-sm text-muted-foreground mb-2">No favorite tasks yet</p>
                    <p className="text-xs text-muted-foreground">
                      Star tasks in your task list to see them here for quick time entry
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {Array.from(favoriteTaskIds).slice(0, 6).map((taskId) => {
                      const task = tasks?.find(t => t.id === taskId);
                      if (!task) {
                        // If we have favorite IDs but can't find the task, show a placeholder
                        return (
                          <div key={taskId} className="flex items-center justify-between p-3 border rounded-lg opacity-50">
                            <div className="flex-1">
                              <SkeletonLoader className="h-4 w-2/3 mb-2" />
                              <SkeletonLoader className="h-3 w-16" />
                            </div>
                            <div className="flex gap-2 ml-4">
                              <SkeletonLoader className="h-8 w-10" />
                              <SkeletonLoader className="h-8 w-10" />
                              <SkeletonLoader className="h-8 w-10" />
                              <SkeletonLoader className="h-8 w-10" />
                            </div>
                          </div>
                        );
                      }
                      
                      return (
                        <div 
                          key={taskId} 
                          className="flex items-center justify-between p-3 border rounded-lg hover-elevate"
                          data-testid={`favorite-task-${task.id}`}
                        >
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm truncate">{getTaskDisplayName(task)}</h4>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="secondary" className="text-xs">
                                {task.taskGroup || 'General'}
                              </Badge>
                              {task.subGroup && (
                                <Badge variant="outline" className="text-xs">
                                  {task.subGroup}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            {[1, 2, 4, 8].map((hours) => (
                              <Button
                                key={hours}
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  // Create a time entry for this favorite task
                                  const timeEntryData = {
                                    employeeId: selectedEmployee,
                                    hours: hours,
                                    description: getTaskDisplayName(task),
                                    date: format(new Date(), 'yyyy-MM-dd'),
                                    taskId: task.id
                                  };
                                  submitTimeMutation.mutate(timeEntryData, {
                                    onSuccess: () => {
                                      toast({
                                        title: "Time logged!",
                                        description: `Added ${hours}h for "${getTaskDisplayName(task)}" ✅`,
                                      });
                                    }
                                  });
                                }}
                                disabled={submitTimeMutation.isPending || !selectedEmployee}
                                className="min-w-[40px] h-8"
                                data-testid={`button-favorite-task-${task.id}-${hours}h`}
                              >
                                {submitTimeMutation.isPending ? (
                                  <div className="flex items-center">
                                    <div className="mr-1">
                                      <AnimatedLoader type="spinner" size="sm" />
                                    </div>
                                    {hours}h
                                  </div>
                                ) : (
                                  `${hours}h`
                                )}
                              </Button>
                            ))}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => toggleFavorite(taskId, e)}
                              className="h-8 w-8 p-0 text-yellow-500 hover:text-yellow-600"
                              data-testid={`unfavorite-task-${task.id}`}
                            >
                              <Star className="h-4 w-4 fill-current" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                    {favoriteTaskIds.size > 6 && (
                      <div className="text-center pt-2">
                        <p className="text-xs text-muted-foreground">
                          Showing 6 of {favoriteTaskIds.size} favorites
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Calendar Tab for Employees */}
          <TabsContent value="calendar" className="mt-0">
            <div className="space-y-6">
              {/* Calendar Grid - Full width on desktop */}
              <Card className="w-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                    <Calendar className="h-5 w-5 text-primary" />
                    Time Calendar
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">Select any date to view or manage your time entries</p>
                </CardHeader>
                <CardContent className="p-4">
                  <div>
                    <CalendarComponent
                      mode="single"
                      selected={selectedDate}
                      onSelect={(date) => {
                        setSelectedDate(date);
                      }}
                      className="w-full"
                      data-testid="professional-calendar"
                      modifiers={{
                      hasEntries: (date) => {
                        if (!timeEntries) return false;
                        const dateKey = format(date, 'yyyy-MM-dd');
                        return timeEntries.some(entry => {
                          const entryDate = entry.date ? new Date(entry.date) : (entry.createdAt ? new Date(entry.createdAt) : new Date());
                          return format(entryDate, 'yyyy-MM-dd') === dateKey;
                        });
                      },
                      completedEightHours: (date) => {
                        if (!timeEntries) return false;
                        const dateKey = format(date, 'yyyy-MM-dd');
                        const dayTotal = timeEntries.reduce((sum, entry) => {
                          const entryDate = entry.date ? new Date(entry.date) : (entry.createdAt ? new Date(entry.createdAt) : new Date());
                          if (format(entryDate, 'yyyy-MM-dd') === dateKey) {
                            return sum + entry.hours;
                          }
                          return sum;
                        }, 0);
                        return dayTotal >= 8;
                      },
                      // Office calendar modifiers - exact Saturday off dates from office calendar
                      saturdayOff: (date) => {
                        if (date.getDay() !== 6) return false; // Not Saturday
                        const offSaturdays2025 = [
                          // January: 11, 25
                          '2025-01-11', '2025-01-25',
                          // February: 8, 22  
                          '2025-02-08', '2025-02-22',
                          // March: 8, 22
                          '2025-03-08', '2025-03-22',
                          // April: 12, 26
                          '2025-04-12', '2025-04-26', 
                          // May: 10, 24
                          '2025-05-10', '2025-05-24',
                          // June: 14, 28
                          '2025-06-14', '2025-06-28',
                          // July: 12, 26
                          '2025-07-12', '2025-07-26',
                          // August: 9, 23
                          '2025-08-09', '2025-08-23',
                          // September: 6, 13 (only 2 Saturdays off - 27th is working)
                          '2025-09-06', '2025-09-13',
                          // October: 11, 25
                          '2025-10-11', '2025-10-25',
                          // November: 8, 22
                          '2025-11-08', '2025-11-22',
                          // December: 13, 27
                          '2025-12-13', '2025-12-27'
                        ];
                        const dateKey = format(date, 'yyyy-MM-dd');
                        return offSaturdays2025.includes(dateKey);
                      },
                      saturdayWork: (date) => {
                        if (date.getDay() !== 6) return false; // Not Saturday
                        const offSaturdays2025 = [
                          '2025-01-11', '2025-01-25', '2025-02-08', '2025-02-22',
                          '2025-03-08', '2025-03-22', '2025-04-12', '2025-04-26', 
                          '2025-05-10', '2025-05-24', '2025-06-14', '2025-06-28',
                          '2025-07-12', '2025-07-26', '2025-08-09', '2025-08-23',
                          '2025-09-06', '2025-09-13', '2025-10-11', '2025-10-25',
                          '2025-11-08', '2025-11-22', '2025-12-13', '2025-12-27'
                        ];
                        const dateKey = format(date, 'yyyy-MM-dd');
                        return !offSaturdays2025.includes(dateKey); // Working Saturday if not in off list
                      },
                      sunday: (date) => date.getDay() === 0,
                      holiday: (date) => {
                        // Office holidays based on the calendar provided
                        const holidays2025 = [
                          // January
                          '2025-01-26', // Republic Day
                          // March  
                          '2025-03-13', // Holi
                          '2025-03-14', // Holi
                          // April
                          '2025-04-10', // Ram Navami
                          '2025-04-18', // Good Friday
                          // May
                          '2025-05-01', // Labour Day
                          '2025-05-12', // Buddha Purnima
                          // June
                          '2025-06-06', // Eid
                          // July
                          '2025-07-07', // Eid al-Adha
                          // August
                          '2025-08-15', // Independence Day
                          '2025-08-16', // Raksha Bandhan
                          // September
                          '2025-09-05', // Janmashtami
                          '2025-09-07', // Ganesh Chaturthi
                          // October
                          '2025-10-02', // Gandhi Jayanti
                          '2025-10-20', // Dussehra
                          '2025-10-31', // Diwali
                          // November
                          '2025-11-05', // Bhai Dooj
                          // December
                          '2025-12-25', // Christmas
                        ];
                        const dateKey = format(date, 'yyyy-MM-dd');
                        return holidays2025.includes(dateKey);
                      }
                    }}
                    modifiersClassNames={{
                      saturdayOff: "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 font-medium",
                      saturdayWork: "bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 font-medium",
                      sunday: "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 font-medium",
                      holiday: "bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 font-medium"
                    }}
                    modifiersStyles={{
                      hasEntries: {
                        backgroundColor: 'hsl(var(--brand-blue) / 0.1)',
                        color: 'hsl(var(--brand-blue))',
                        fontWeight: '600'
                      },
                      completedEightHours: {
                        backgroundColor: 'hsl(var(--brand-green) / 0.1)',
                        color: 'hsl(var(--brand-green))',
                        fontWeight: '600'
                      }
                    }}
                  />
                  </div>
                </CardContent>
              </Card>

              {/* Selected Date Details */}
              <Card className="w-full">
                <CardHeader>
                  <CardTitle className="text-lg">
                    {selectedDate ? format(selectedDate, 'MMMM dd, yyyy') : 'Select a Date'}
                  </CardTitle>
                  {selectedDate && (
                    <p className="text-sm text-muted-foreground">
                      {isSameDay(selectedDate, new Date()) ? 'Today' : format(selectedDate, 'EEEE')}
                    </p>
                  )}
                </CardHeader>
                <CardContent>
                  {selectedDate ? (
                    (() => {
                      const dayEntries = timeEntries?.filter(entry => {
                        const entryDate = entry.date ? new Date(entry.date) : (entry.createdAt ? new Date(entry.createdAt) : new Date());
                        return isSameDay(entryDate, selectedDate);
                      }) || [];
                      
                      const totalHours = dayEntries.reduce((sum, entry) => sum + entry.hours, 0);
                      
                      // Check if selected date is a holiday
                      const holidays2025 = {
                        '2025-01-26': 'Republic Day',
                        '2025-03-13': 'Holi (Day 1)',
                        '2025-03-14': 'Holi (Day 2)',
                        '2025-04-10': 'Ram Navami',
                        '2025-04-18': 'Good Friday',
                        '2025-05-01': 'Labour Day',
                        '2025-05-12': 'Buddha Purnima',
                        '2025-06-06': 'Eid ul-Fitr',
                        '2025-07-07': 'Eid al-Adha',
                        '2025-08-15': 'Independence Day',
                        '2025-08-16': 'Raksha Bandhan',
                        '2025-09-05': 'Janmashtami',
                        '2025-09-07': 'Ganesh Chaturthi',
                        '2025-10-02': 'Gandhi Jayanti',
                        '2025-10-20': 'Dussehra',
                        '2025-10-31': 'Diwali',
                        '2025-11-05': 'Bhai Dooj',
                        '2025-12-25': 'Christmas'
                      };

                      const dateKey = format(selectedDate, 'yyyy-MM-dd');
                      const holidayName = holidays2025[dateKey as keyof typeof holidays2025];
                      const isHoliday = !!holidayName;
                      const isSunday = selectedDate.getDay() === 0;
                      
                      // Check Saturday type using exact office calendar dates
                      const offSaturdays2025 = [
                        '2025-01-11', '2025-01-25', '2025-02-08', '2025-02-22',
                        '2025-03-08', '2025-03-22', '2025-04-12', '2025-04-26', 
                        '2025-05-10', '2025-05-24', '2025-06-14', '2025-06-28',
                        '2025-07-12', '2025-07-26', '2025-08-09', '2025-08-23',
                        '2025-09-06', '2025-09-13', '2025-10-11', '2025-10-25',
                        '2025-11-08', '2025-11-22', '2025-12-13', '2025-12-27'
                      ];
                      const isSaturdayOff = selectedDate.getDay() === 6 && offSaturdays2025.includes(dateKey);
                      const isSaturdayWork = selectedDate.getDay() === 6 && !offSaturdays2025.includes(dateKey);

                      return (
                        <div className="space-y-4">
                          {/* Day Status Badge */}
                          {isHoliday && (
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              {holidayName}
                            </div>
                          )}
                          
                          {isSunday && !isHoliday && (
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-sm font-medium">
                              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                              Weekend
                            </div>
                          )}
                          
                          {isSaturdayOff && !isHoliday && (
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-sm font-medium">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              Saturday Off
                            </div>
                          )}
                          
                          {isSaturdayWork && !isHoliday && (
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-100 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 rounded-full text-sm font-medium">
                              <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                              Work Day
                            </div>
                          )}

                          {/* Daily Summary */}
                          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium">Total Hours</span>
                              <span className={`font-bold ${
                                totalHours >= 8 ? 'text-green-600' : 
                                totalHours >= 6 ? 'text-yellow-600' : 'text-red-600'
                              }`}>
                                {totalHours.toFixed(1)}h
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full transition-all ${
                                  totalHours >= 8 ? 'bg-green-500' : 
                                  totalHours >= 6 ? 'bg-yellow-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${Math.min((totalHours / 8) * 100, 100)}%` }}
                              ></div>
                            </div>
                            {totalHours >= 8 && (
                              <p className="text-xs text-green-600 mt-1">✓ Target achieved!</p>
                            )}
                          </div>

                          {/* Time Entries */}
                          {dayEntries.length > 0 ? (
                            <div className="space-y-2">
                              <h4 className="font-medium text-sm">Time Entries:</h4>
                              {dayEntries.map((entry, index) => (
                                <div key={entry.id || index} className="flex items-center justify-between p-2 border rounded">
                                  <div className="flex-1">
                                    <p className="text-sm font-medium">{entry.description}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {format(entry.date ? new Date(entry.date) : (entry.createdAt ? new Date(entry.createdAt) : new Date()), 'HH:mm')}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline">{entry.hours}h</Badge>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleEditTimeEntry(entry)}
                                      data-testid={`calendar-edit-entry-${entry.id}`}
                                      className="text-blue-500 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950 p-1 h-auto"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDeleteTimeEntry(entry.id)}
                                      data-testid={`calendar-delete-entry-${entry.id}`}
                                      className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950 p-1 h-auto"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-4">
                              <p className="text-sm text-muted-foreground">No entries for this date</p>
                            </div>
                          )}

                          {/* Hierarchical Quick Entry for Selected Date */}
                          <div className="pt-4 border-t">
                            <h4 className="font-medium text-sm mb-3">Quick Time Entry:</h4>
                            
                            {(() => {
                              // Use department tasks for shared selection, individual tasks as fallback
                              const baseTasks = hasAdminAccess 
                                ? (tasks || []) 
                                : (departmentTasks && departmentTasks.length > 0) 
                                  ? departmentTasks 
                                  : (tasks || []);
                              
                              // Filter out tasks from hidden groups for consistent behavior
                              const availableTasks = baseTasks.filter(task => !hiddenGroups.has(task.taskGroup || ''));
                              
                              if (availableTasks && availableTasks.length > 0) {
                                return (
                                <div className="space-y-4">
                                  {/* Favorite Tasks Section */}
                                  {favoriteTaskIds && favoriteTaskIds.size > 0 && (
                                    <div className="bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                                      <div className="flex items-center gap-2 mb-2">
                                        <div className="text-lg">⭐</div>
                                        <h4 className="font-medium text-sm text-yellow-800 dark:text-yellow-200">Favorite Tasks</h4>
                                      </div>
                                      <div className="space-y-2">
                                        {Array.from(favoriteTaskIds).map(taskId => {
                                          const task = availableTasks.find(t => t.id === taskId);
                                          if (!task) return null;
                                          
                                          return (
                                            <div key={task.id} className="border rounded-lg p-2 bg-white dark:bg-gray-900/50">
                                              <div className="flex items-start justify-between mb-2">
                                                <p className="text-xs font-medium">⭐ {getTaskDisplayName(task)}</p>
                                                <div className="text-xs px-2 py-1 rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300">
                                                  Favorite
                                                </div>
                                              </div>
                                              <div className="flex flex-wrap gap-1">
                                                {[1, 2, 4, 8].map((hours) => (
                                                  <Button
                                                    key={hours}
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => {
                                                      submitTimeMutation.mutate({
                                                        employeeId: queryEmployeeId || '',
                                                        taskId: task.id,
                                                        description: getTaskDisplayName(task),
                                                        hours: hours,
                                                        date: format(selectedDate || new Date(), 'yyyy-MM-dd')
                                                      });
                                                      toast({
                                                        title: "Time logged!",
                                                        description: `Added ${hours}h for "${getTaskDisplayName(task)}" ⭐`,
                                                      });
                                                    }}
                                                    disabled={submitTimeMutation.isPending}
                                                    className="h-6 px-2 text-xs"
                                                    data-testid={`button-favorite-task-${task.id}-${hours}h`}
                                                  >
                                                    {hours}h
                                                  </Button>
                                                ))}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                  
                                  {/* Department Tasks Header */}
                                  {!hasAdminAccess && departmentTasks && departmentTasks.length > 0 && (
                                    <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                                      <div className="flex items-center gap-2 mb-1">
                                        <div className="text-lg">🤝</div>
                                        <h4 className="font-medium text-sm text-blue-800 dark:text-blue-200">Department Shared Tasks</h4>
                                      </div>
                                      <p className="text-xs text-blue-600 dark:text-blue-300">
                                        Select tasks created by you and your {employee?.department} department colleagues
                                      </p>
                                    </div>
                                  )}
                                  
                                  {/* Step 1: Select Group */}
                                  {!selectedGroup && (
                                    <div>
                                      <p className="text-xs font-medium text-muted-foreground mb-2">Select Group:</p>
                                      <div className="grid grid-cols-1 gap-2">
                                        {(() => {
                                          const groups = Array.from(new Set(availableTasks.map(task => task.taskGroup).filter(Boolean)));
                                          return groups.map((group) => (
                                          <Button
                                            key={group}
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setSelectedGroup(group!)}
                                            className="text-left justify-start h-8"
                                          >
                                            📁 {group}
                                          </Button>
                                        ));
                                      })()}
                                    </div>
                                  </div>
                                )}
                                
                                {/* Step 2: Select Subgroup or Task */}
                                {selectedGroup && !selectedSubGroup && (
                                  <div>
                                    <div className="flex items-center gap-2 mb-2">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setSelectedGroup("")}
                                        className="p-1 h-6 w-6"
                                      >
                                        ←
                                      </Button>
                                      <p className="text-xs font-medium text-muted-foreground">Select Task in "{selectedGroup}":</p>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2">
                                      {(() => {
                                        const groupTasks = availableTasks.filter(task => task.taskGroup === selectedGroup);
                                        const subgroups = Array.from(new Set(groupTasks.map(task => task.subGroup).filter(Boolean)));
                                        
                                        return (
                                          <>
                                            {/* Direct tasks without subgroups */}
                                            {groupTasks.filter(task => !task.subGroup).map((task) => {
                                              const taskCreator = hasAdminAccess 
                                                ? employees?.find(emp => emp.id === task.employeeId)
                                                : departmentEmployees?.find(emp => emp.id === task.employeeId) || employees?.find(emp => emp.id === task.employeeId);
                                              const isOwnTask = task.employeeId === employee?.id;
                                              
                                              return (
                                                <div key={task.id} className="border rounded-lg p-2">
                                                  <div className="flex items-start justify-between mb-2">
                                                    <p className="text-xs font-medium">📄 {getTaskDisplayName(task)}</p>
                                                    <div className={`text-xs px-2 py-1 rounded-full ${
                                                      isOwnTask 
                                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                                        : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                                    }`}>
                                                      {isOwnTask ? 'Your task' : `${taskCreator?.name || 'Colleague'}'s task`}
                                                    </div>
                                                  </div>
                                                <div className="flex flex-wrap gap-1">
                                                  {quickHourOptions.map((hours) => (
                                                    <Button
                                                      key={hours}
                                                      variant="outline"
                                                      size="sm"
                                                      onClick={() => {
                                                        submitTimeMutation.mutate({
                                                          employeeId: queryEmployeeId || '',
                                                          taskId: task.id,
                                                          description: getTaskDisplayName(task),
                                                          hours: hours,
                                                          date: format(selectedDate || new Date(), 'yyyy-MM-dd')
                                                        });
                                                        toast({
                                                          title: "Time logged!",
                                                          description: `Added ${hours}h for "${getTaskDisplayName(task)}" on ${format(selectedDate, 'MMM dd')}`,
                                                        });
                                                        setSelectedGroup("");
                                                      }}
                                                      disabled={submitTimeMutation.isPending}
                                                      className="h-6 px-2 text-xs"
                                                    >
                                                      {hours}h
                                                    </Button>
                                                  ))}
                                                </div>
                                              </div>
                                              );
                                            })}
                                            
                                            {/* Subgroups */}
                                            {subgroups.map((subgroup) => (
                                              <Button
                                                key={subgroup}
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setSelectedSubGroup(subgroup!)}
                                                className="text-left justify-start h-8"
                                              >
                                                📂 {subgroup}
                                              </Button>
                                            ))}
                                          </>
                                        );
                                      })()}
                                    </div>
                                  </div>
                                )}
                                
                                {/* Step 3: Tasks in Selected Subgroup */}
                                {selectedGroup && selectedSubGroup && (
                                  <div>
                                    <div className="flex items-center gap-2 mb-2">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setSelectedSubGroup("")}
                                        className="p-1 h-6 w-6"
                                      >
                                        ←
                                      </Button>
                                      <p className="text-xs font-medium text-muted-foreground">Tasks in "{selectedSubGroup}":</p>
                                    </div>
                                    <div className="space-y-2">
                                      {availableTasks.filter(task => task.taskGroup === selectedGroup && task.subGroup === selectedSubGroup).map((task) => {
                                        const taskCreator = hasAdminAccess 
                                          ? employees?.find(emp => emp.id === task.employeeId)
                                          : departmentEmployees?.find(emp => emp.id === task.employeeId) || employees?.find(emp => emp.id === task.employeeId);
                                        const isOwnTask = task.employeeId === employee?.id;
                                        
                                        return (
                                          <div key={task.id} className="border rounded-lg p-2">
                                            <div className="flex items-start justify-between mb-2">
                                              <p className="text-xs font-medium">📄 {getTaskDisplayName(task)}</p>
                                              <div className={`text-xs px-2 py-1 rounded-full ${
                                                isOwnTask 
                                                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                              }`}>
                                                {isOwnTask ? 'Your task' : `${taskCreator?.name || 'Colleague'}'s task`}
                                              </div>
                                            </div>
                                          <div className="flex flex-wrap gap-1">
                                            {quickHourOptions.map((hours) => (
                                              <Button
                                                key={hours}
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                  submitTimeMutation.mutate({
                                                    employeeId: queryEmployeeId || '',
                                                    taskId: task.id,
                                                    description: getTaskDisplayName(task),
                                                    hours: hours,
                                                    date: format(selectedDate || new Date(), 'yyyy-MM-dd')
                                                  });
                                                  toast({
                                                    title: "Time logged!",
                                                    description: `Added ${hours}h for "${getTaskDisplayName(task)}" on ${format(selectedDate, 'MMM dd')}`,
                                                  });
                                                  setSelectedGroup("");
                                                  setSelectedSubGroup("");
                                                }}
                                                disabled={submitTimeMutation.isPending}
                                                className="h-6 px-2 text-xs"
                                              >
                                                {hours}h
                                              </Button>
                                            ))}
                                          </div>
                                        </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                                );
                              } else {
                                return (
                                  <div className="text-center py-4">
                                    <p className="text-xs text-muted-foreground">No tasks available in your department.</p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      {hasAdminAccess ? 'Create tasks to get started.' : 'Ask colleagues to create shared tasks or create your own.'}
                                    </p>
                                  </div>
                                );
                              }
                            })()}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="text-center py-8">
                      <Calendar className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Select a date to view details</p>
                    </div>
                  )}
                </CardContent>
              </Card>

            </div>
          </TabsContent>

          {/* Team Progress Tab */}
          <TabsContent value="teamProgress" className="mt-0">
            <div className="space-y-6">
              {/* Pivot Time Analysis Export Section */}
              <Card className="bg-white border border-blue-100 shadow-sm hover:shadow-md transition-shadow border-l-4 border-l-blue-500" data-testid="card-pivot-export">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                      <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-800 dark:text-white">Comprehensive Team Analysis</h3>
                      <p className="text-sm text-muted-foreground">
                        Export complete time analysis with pivot tables and team data format in multiple sheets
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:items-end">
                    <div className="space-y-2">
                      <Label htmlFor="pivot-export-start-date" className="text-sm font-medium">
                        Start Date
                      </Label>
                      <Input
                        id="pivot-export-start-date"
                        type="date"
                        value={pivotExportStartDate}
                        onChange={(e) => setPivotExportStartDate(e.target.value)}
                        className="w-full h-10"
                        data-testid="input-pivot-export-start-date"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pivot-export-end-date" className="text-sm font-medium">
                        End Date
                      </Label>
                      <Input
                        id="pivot-export-end-date"
                        type="date"
                        value={pivotExportEndDate}
                        onChange={(e) => setPivotExportEndDate(e.target.value)}
                        className="w-full h-10"
                        data-testid="input-pivot-export-end-date"
                      />
                    </div>
                    <div className="space-y-2 lg:space-y-0">
                      <Label className="text-sm font-medium lg:invisible">Export</Label>
                      <Button
                        onClick={() => {
                          exportPivotAnalysisMutation.mutate({
                            startDate: pivotExportStartDate,
                            endDate: pivotExportEndDate,
                            department: hasAdminAccess ? undefined : employee?.department
                          });
                        }}
                        disabled={exportPivotAnalysisMutation.isPending}
                        className="w-full h-10"
                        data-testid="button-export-pivot-analysis"
                      >
                        {exportPivotAnalysisMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Exporting...
                          </>
                        ) : (
                          <>
                            <BarChart3 className="h-4 w-4 mr-2" />
                            Export Pivot Analysis
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>


              {/* Team Hours by Activity Section */}
              <Card className="bg-white border border-blue-100 shadow-sm hover:shadow-md transition-shadow border-l-4 border-l-green-500" data-testid="card-team-activity">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-green-500" />
                    Team Hours by Activity
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Analyze how your team spends time across different activities and projects
                  </p>
                </CardHeader>
                <CardContent>
                  {/* Controls Row */}
                  <div className="space-y-4 sm:space-y-0 sm:flex sm:flex-wrap sm:gap-4 mb-6 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                    {/* Date Range Picker */}
                    <div className="space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-2">
                      <div className="flex items-center gap-2 sm:gap-1">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <Label className="text-sm font-medium">Date Range:</Label>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Select 
                          value={teamActivityDateRange.start} 
                          onValueChange={(value) => {
                            setTeamActivityDateRange(prev => ({ ...prev, start: value }));
                            setTeamActivitySelectedGroup(null);
                            setTeamActivitySelectedSubGroup(null);
                          }}
                          data-testid="select-team-activity-start-date"
                        >
                          <SelectTrigger className="w-32 h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 12 }, (_, i) => {
                              const date = new Date();
                              date.setMonth(date.getMonth() - i);
                              const value = format(date, 'yyyy-MM');
                              return (
                                <SelectItem key={value} value={value}>
                                  {format(date, 'MMM yyyy')}
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                        <span className="text-muted-foreground text-sm">to</span>
                        <Select 
                          value={teamActivityDateRange.end} 
                          onValueChange={(value) => {
                            setTeamActivityDateRange(prev => ({ ...prev, end: value }));
                            setTeamActivitySelectedGroup(null);
                            setTeamActivitySelectedSubGroup(null);
                          }}
                          data-testid="select-team-activity-end-date"
                        >
                          <SelectTrigger className="w-32 h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 12 }, (_, i) => {
                              const date = new Date();
                              date.setMonth(date.getMonth() - i);
                              const value = format(date, 'yyyy-MM');
                              return (
                                <SelectItem key={value} value={value}>
                                  {format(date, 'MMM yyyy')}
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Member Filter */}
                    <div className="space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-2">
                      <div className="flex items-center gap-2 sm:gap-1">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <Label className="text-sm font-medium">Member:</Label>
                      </div>
                      <Select 
                        value={teamActivitySelectedMember} 
                        onValueChange={(value) => {
                          setTeamActivitySelectedMember(value);
                          setTeamActivitySelectedGroup(null);
                          setTeamActivitySelectedSubGroup(null);
                        }}
                        data-testid="select-team-activity-member"
                      >
                        <SelectTrigger className="w-full sm:w-40 h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Team</SelectItem>
                          {(() => {
                            const allEmployees = hasAdminAccess 
                              ? (employees || [])
                              : (departmentEmployees || []);
                            return allEmployees.map((emp: any) => (
                              <SelectItem key={emp.id} value={emp.id}>
                                {emp.name}
                              </SelectItem>
                            ));
                          })()}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Activity Analysis Content */}
                  {(() => {
                    // Get appropriate data based on admin status
                    const timeEntries = teamTimeEntries || [];
                    const teamTasks = hasAdminAccess 
                      ? (tasks || []) 
                      : (departmentTasks || []);

                    // Filter time entries by date range
                    const filteredEntries = timeEntries.filter(entry => {
                      if (!entry.date) return false;
                      const entryDate = new Date(entry.date);
                      const entryMonth = format(entryDate, 'yyyy-MM');
                      return entryMonth >= teamActivityDateRange.start && entryMonth <= teamActivityDateRange.end;
                    }).filter(entry => {
                      // Filter by selected member if not "all"
                      if (teamActivitySelectedMember === "all") return true;
                      return entry.employeeId === teamActivitySelectedMember;
                    });

                    const totalHours = filteredEntries.reduce((sum, entry) => sum + entry.hours, 0);

                    if (filteredEntries.length === 0) {
                      return (
                        <div className="text-center py-8">
                          <BarChart3 className="h-12 w-12 mx-auto mb-3 text-gray-400 dark:text-gray-500" />
                          <p className="text-muted-foreground">No activity data found</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Try adjusting your date range or member filter
                          </p>
                        </div>
                      );
                    }

                    // Breadcrumb navigation
                    const renderBreadcrumb = () => (
                      <div className="mb-4">
                        <nav className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() => {
                              setTeamActivitySelectedGroup(null);
                              setTeamActivitySelectedSubGroup(null);
                            }}
                            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-500 transition-all text-sm font-medium shadow-sm"
                            data-testid="breadcrumb-team-groups"
                          >
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            Groups
                          </button>
                          {teamActivitySelectedGroup && (
                            <>
                              <ChevronRight className="h-4 w-4 text-slate-400" />
                              <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-500 transition-all text-sm font-medium shadow-sm">
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                {teamActivitySelectedGroup}
                              </div>
                            </>
                          )}
                        </nav>
                      </div>
                    );

                    // GROUP LEVEL VIEW
                    if (!teamActivitySelectedGroup) {
                      const groupData = filteredEntries.reduce((groups, entry) => {
                        // Find associated task for group info
                        let relatedTask = teamTasks.find(task => task.id === entry.taskId);
                        
                        // If no task found by taskId, try to match by description/title
                        if (!relatedTask && entry.description) {
                          relatedTask = teamTasks.find(task => 
                            getTaskDisplayName(task)?.toLowerCase() === entry.description?.toLowerCase()
                          );
                        }
                        
                        const group = relatedTask?.taskGroup || 'Unassigned Time Entries';
                        
                        if (!groups[group]) {
                          groups[group] = {
                            totalHours: 0,
                            entries: [],
                            subgroups: new Set()
                          };
                        }
                        groups[group].totalHours += entry.hours;
                        groups[group].entries.push(entry);
                        
                        if (relatedTask?.subGroup) {
                          groups[group].subgroups.add(relatedTask.subGroup);
                        }
                        
                        return groups;
                      }, {} as Record<string, { totalHours: number; entries: typeof filteredEntries; subgroups: Set<string> }>);

                      const sortedGroups = Object.entries(groupData)
                        .sort(([, a], [, b]) => b.totalHours - a.totalHours);

                      return (
                        <>
                          {renderBreadcrumb()}
                          
                          {/* Summary Header */}
                          <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg p-4 mb-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="font-semibold text-gray-800 dark:text-white">
                                  {teamActivitySelectedMember === "all" ? "Team Activity" : 
                                   (() => {
                                     const allEmployees = hasAdminAccess 
                                       ? (employees || [])
                                       : (departmentEmployees || []);
                                     const selectedEmp = allEmployees.find((emp: any) => emp.id === teamActivitySelectedMember);
                                     return selectedEmp?.name || "Member Activity";
                                   })()
                                  } - Groups
                                </h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300">
                                  {sortedGroups.length} different groups • Click to drill down
                                </p>
                              </div>
                              <div className="text-right">
                                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                                  {totalHours.toFixed(1)}h
                                </div>
                                <p className="text-xs text-gray-500">Total Hours</p>
                              </div>
                            </div>
                          </div>

                          {/* Group List */}
                          <div className="space-y-3">
                            {sortedGroups.map(([group, data], index) => {
                              const percentage = totalHours > 0 ? (data.totalHours / totalHours) * 100 : 0;
                              const isTopGroup = index < 3;
                              
                              return (
                                <div 
                                  key={group} 
                                  onClick={() => setTeamActivitySelectedGroup(group)}
                                  className={`border rounded-lg p-4 transition-all hover:scale-[1.02] hover:-translate-y-1 cursor-pointer ${
                                    isTopGroup ? 'bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border-yellow-200 dark:border-yellow-700' : ''
                                  }`}
                                  style={{
                                    boxShadow: isTopGroup ? '0 8px 20px rgba(255, 193, 7, 0.1)' : '0 4px 12px rgba(0, 0, 0, 0.05)'
                                  }}
                                  data-testid={`team-activity-group-${group.toLowerCase().replace(/\s+/g, '-')}`}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                      {isTopGroup && <Star className="h-4 w-4 text-blue-500" />}
                                      <div className="w-3 h-3 rounded-full bg-green-500"></div>
                                      <h5 className="font-medium text-sm">{group}</h5>
                                      <ChevronRight className="h-4 w-4 text-gray-400" />
                                    </div>
                                    <div className="text-right">
                                      <div className="font-bold text-lg">{data.totalHours.toFixed(1)}h</div>
                                      <div className="text-xs text-muted-foreground">{percentage.toFixed(1)}%</div>
                                    </div>
                                  </div>
                                  
                                  {/* Progress Bar */}
                                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-2">
                                    <div 
                                      className={`h-2 rounded-full transition-all ${
                                        isTopGroup 
                                          ? 'bg-gradient-to-r from-yellow-400 to-orange-500' 
                                          : 'bg-gradient-to-r from-green-400 to-blue-500'
                                      }`}
                                      style={{ width: `${percentage}%` }}
                                    ></div>
                                  </div>
                                  
                                  {/* Group Details */}
                                  <div className="text-xs text-muted-foreground">
                                    {data.entries.length} {data.entries.length === 1 ? 'entry' : 'entries'} • 
                                    {data.subgroups.size > 0 ? ` ${data.subgroups.size} subgroups • ` : ' '}
                                    Avg: {(data.totalHours / data.entries.length).toFixed(1)}h per session
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      );
                    }

                    // ACTIVITY LEVEL VIEW - Skip subgroup level for simplicity
                    if (teamActivitySelectedGroup && !teamActivitySelectedSubGroup) {
                      const groupEntries = filteredEntries.filter(entry => {
                        let relatedTask = teamTasks.find(task => task.id === entry.taskId);
                        
                        // If no task found by taskId, try to match by description/title
                        if (!relatedTask && entry.description) {
                          relatedTask = teamTasks.find(task => 
                            getTaskDisplayName(task)?.toLowerCase() === entry.description?.toLowerCase()
                          );
                        }
                        
                        const group = relatedTask?.taskGroup || 'Unassigned Time Entries';
                        return group === teamActivitySelectedGroup;
                      });

                      // Go directly to activities
                      const activityData = groupEntries.reduce((activities, entry) => {
                        const activity = entry.description || 'Untitled Activity';
                        
                        if (!activities[activity]) {
                          activities[activity] = {
                            totalHours: 0,
                            entries: []
                          };
                        }
                        activities[activity].totalHours += entry.hours;
                        activities[activity].entries.push(entry);
                        
                        return activities;
                      }, {} as Record<string, { totalHours: number; entries: typeof filteredEntries }>);

                      const sortedActivities = Object.entries(activityData)
                        .sort(([, a], [, b]) => b.totalHours - a.totalHours);

                      const groupTotalHours = groupEntries.reduce((sum, entry) => sum + entry.hours, 0);

                      return (
                        <>
                          {renderBreadcrumb()}
                          
                          {/* Activity Summary Header */}
                          <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-4 mb-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="font-semibold text-gray-800 dark:text-white">
                                  {teamActivitySelectedGroup} Activities
                                </h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300">
                                  {sortedActivities.length} different activities
                                </p>
                              </div>
                              <div className="text-right">
                                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                                  {groupTotalHours.toFixed(1)}h
                                </div>
                                <p className="text-xs text-gray-500">Group Total</p>
                              </div>
                            </div>
                          </div>

                          {/* Activity List */}
                          <div className="space-y-3">
                            {sortedActivities.map(([activity, data], index) => {
                              const percentage = groupTotalHours > 0 ? (data.totalHours / groupTotalHours) * 100 : 0;
                              const isTopActivity = index < 3;
                              
                              return (
                                <div 
                                  key={activity} 
                                  className={`border rounded-lg p-4 transition-all ${
                                    isTopActivity ? 'bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border-purple-200 dark:border-purple-700' : ''
                                  }`}
                                  style={{
                                    boxShadow: isTopActivity ? '0 8px 20px rgba(147, 51, 234, 0.1)' : '0 4px 12px rgba(0, 0, 0, 0.05)'
                                  }}
                                  data-testid={`team-activity-item-${activity.toLowerCase().replace(/\s+/g, '-')}`}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                      {isTopActivity && <Star className="h-4 w-4 text-purple-500" />}
                                      <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                                      <h5 className="font-medium text-sm">{activity}</h5>
                                    </div>
                                    <div className="text-right">
                                      <div className="font-bold text-lg">{data.totalHours.toFixed(1)}h</div>
                                      <div className="text-xs text-muted-foreground">{percentage.toFixed(1)}%</div>
                                    </div>
                                  </div>
                                  
                                  {/* Progress Bar */}
                                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-2">
                                    <div 
                                      className={`h-2 rounded-full transition-all ${
                                        isTopActivity 
                                          ? 'bg-gradient-to-r from-purple-400 to-pink-500' 
                                          : 'bg-gradient-to-r from-purple-300 to-pink-400'
                                      }`}
                                      style={{ width: `${percentage}%` }}
                                    ></div>
                                  </div>
                                  
                                  {/* Activity Details */}
                                  <div className="text-xs text-muted-foreground">
                                    {data.entries.length} {data.entries.length === 1 ? 'session' : 'sessions'} • 
                                    Avg: {(data.totalHours / data.entries.length).toFixed(1)}h per session
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      );
                    }

                    return null;
                  })()}
                </CardContent>
              </Card>

              {/* Department Competition Dashboard */}
              {(() => {
                // Use department-specific data for non-admin users, all data for admin users
                const allEmployees = hasAdminAccess 
                  ? (employees || [])
                  : (departmentEmployees || []);
                const timeEntries = teamTimeEntries || [];
                const teamTasks = hasAdminAccess 
                  ? (tasks || []) 
                  : (departmentTasks || []);
                
                if (allEmployees.length === 0 || timeEntries.length === 0) {
                  return (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      <Card className="card-3d">
                        <CardContent className="p-6">
                          <div className="text-center text-muted-foreground">
                            <p className="text-sm">No competition data yet</p>
                            <p className="text-xs">Start logging time to see rankings!</p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  );
                }

                // Calculate competitive metrics for each employee
                const employeeStats = allEmployees.map((emp: any) => {
                  const empEntries = timeEntries.filter(entry => entry.employeeId === emp.id);
                  const empTasks = teamTasks?.filter(task => task.employeeId === emp.id) || [];
                  
                  const todayEntries = empEntries.filter(entry => {
                    const entryDate = entry.date ? new Date(entry.date) : new Date(entry.createdAt!);
                    return format(entryDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                  });
                  
                  const thisWeekEntries = empEntries.filter(entry => {
                    const entryDate = entry.date ? new Date(entry.date) : new Date(entry.createdAt!);
                    const weekStart = new Date();
                    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
                    return entryDate >= weekStart;
                  });
                  
                  const thisMonthEntries = empEntries.filter(entry => {
                    const entryDate = entry.date ? new Date(entry.date) : new Date(entry.createdAt!);
                    return format(entryDate, 'yyyy-MM') === format(new Date(), 'yyyy-MM');
                  });

                  const todayHours = todayEntries.reduce((sum, entry) => sum + entry.hours, 0);
                  const weeklyHours = thisWeekEntries.reduce((sum, entry) => sum + entry.hours, 0);
                  const monthlyHours = thisMonthEntries.reduce((sum, entry) => sum + entry.hours, 0);
                  const completedTasks = empTasks.filter(task => task.status === 'completed').length;
                  
                  // Calculate streak (consecutive days with entries)
                  const streak = (() => {
                    let days = 0;
                    const today = new Date();
                    for (let i = 0; i < 30; i++) {
                      const checkDate = new Date(today);
                      checkDate.setDate(today.getDate() - i);
                      const hasEntry = empEntries.some(entry => {
                        const entryDate = entry.date ? new Date(entry.date) : new Date(entry.createdAt!);
                        return format(entryDate, 'yyyy-MM-dd') === format(checkDate, 'yyyy-MM-dd');
                      });
                      if (hasEntry) days++;
                      else break;
                    }
                    return days;
                  })();

                  return {
                    ...emp,
                    todayHours,
                    weeklyHours,
                    monthlyHours,
                    completedTasks,
                    streak,
                    totalEntries: empEntries.length
                  };
                });

                return (
                  <div className="space-y-6">
                    {/* Team Member Cards */}
                    <Card className="bg-white border border-red-100 shadow-sm hover:shadow-md transition-shadow"
                    data-testid="card-team-progress">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-6 w-6" style={{color: 'hsl(var(--brand-red))'}} />
                    Team Member Progress
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {hasAdminAccess 
                      ? "Track the progress of all team members" 
                      : "Your individual progress and metrics"
                    }
                  </p>
                </CardHeader>
                <CardContent>
                  {(() => {
                    // Show loading state while data is being fetched
                    if (!employees || (!teamTimeEntries && hasAdminAccess)) {
                      return (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                          {[...Array(6)].map((_, i) => (
                            <div key={i} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 shadow-sm min-h-[200px]">
                              <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full animate-pulse"></div>
                                <div className="flex-1">
                                  <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded animate-pulse mb-2"></div>
                                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-2/3"></div>
                                </div>
                              </div>
                              <div className="space-y-3">
                                {[...Array(4)].map((_, j) => (
                                  <div key={j} className="flex justify-between items-center">
                                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-1/3"></div>
                                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-1/4"></div>
                                  </div>
                                ))}
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 animate-pulse mt-3"></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    }

                    // Show appropriate employees based on user role and department
                    const displayEmployees = hasAdminAccess 
                      ? (employees || [])
                      : (employees || []).filter(emp => emp.department === employee?.department);
                    
                    if (displayEmployees.length === 0) {
                      return (
                        <div className="text-center py-8">
                          <Users className="h-12 w-12 mx-auto mb-3 text-gray-400 dark:text-gray-500" />
                          <p className="text-muted-foreground">
                            {hasAdminAccess ? "No team members found" : `No colleagues found in ${employee?.department} department`}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {hasAdminAccess ? "Team members will appear here once they are added" : "Colleagues from your department will appear here for competition"}
                          </p>
                        </div>
                      );
                    }

                    // Competitive employee rankings
                    const rankedEmployees = displayEmployees.map((emp: any) => {
                      const employeeEntries = teamTimeEntries?.filter(entry => entry.employeeId === emp.id) || [];
                      const employeeTasks = tasks?.filter(task => task.employeeId === emp.id) || [];
                      
                      const todayEntries = employeeEntries.filter(entry => {
                        const entryDate = entry.date ? new Date(entry.date) : new Date(entry.createdAt!);
                        return format(entryDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                      });
                      const todayHours = todayEntries.reduce((sum, entry) => sum + entry.hours, 0);
                      
                      const thisMonthEntries = employeeEntries.filter(entry => {
                        const entryDate = entry.date ? new Date(entry.date) : new Date(entry.createdAt!);
                        return format(entryDate, 'yyyy-MM') === format(new Date(), 'yyyy-MM');
                      });
                      const monthlyHours = thisMonthEntries.reduce((sum, entry) => sum + entry.hours, 0);
                      const totalHours = employeeEntries.reduce((sum, entry) => sum + entry.hours, 0);
                      const avgHoursPerActivity = employeeEntries.length > 0 ? totalHours / employeeEntries.length : 0;
                      const numberOfActivities = employeeEntries.length;
                      const completedTasks = employeeTasks.filter(task => task.status === 'completed').length;
                      const taskCompletionRate = employeeTasks.length > 0 ? (completedTasks / employeeTasks.length) * 100 : 0;
                      
                      // Calculate comprehensive leadership score based on multiple factors
                      const leadershipScore = 
                        (monthlyHours * 0.4) +           // 40% weight for monthly hours
                        (avgHoursPerActivity * 0.25) +   // 25% weight for efficiency (avg hours per activity)
                        (numberOfActivities * 0.2) +    // 20% weight for engagement (number of activities)
                        (taskCompletionRate * 0.15);    // 15% weight for task completion effectiveness
                      
                      return { ...emp, todayHours, monthlyHours, totalHours, avgHoursPerActivity, numberOfActivities, taskCompletionRate, leadershipScore, employeeEntries, employeeTasks };
                    }).sort((a, b) => b.leadershipScore - a.leadershipScore);

                    return (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {rankedEmployees.map((emp: any, rankIndex: number) => {
                          // Calculate employee's progress metrics
                          const employeeEntries = emp.employeeEntries;
                          const employeeTasks = emp.employeeTasks;
                          
                          const totalHours = employeeEntries.reduce((sum: number, entry: any) => sum + entry.hours, 0);
                          const thisMonthEntries = employeeEntries.filter((entry: any) => {
                            const entryDate = entry.date ? new Date(entry.date) : new Date(entry.createdAt!);
                            return format(entryDate, 'yyyy-MM') === format(new Date(), 'yyyy-MM');
                          });
                          const monthlyHours = thisMonthEntries.reduce((sum: number, entry: any) => sum + entry.hours, 0);
                          
                          const todayEntries = employeeEntries.filter((entry: any) => {
                            const entryDate = entry.date ? new Date(entry.date) : new Date(entry.createdAt!);
                            return format(entryDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                          });
                          const todayHours = todayEntries.reduce((sum: number, entry: any) => sum + entry.hours, 0);
                          
                          const completedTasks = employeeTasks.filter((task: any) => task.status === 'completed').length;
                          const totalTasks = employeeTasks.length;
                          const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

                          // Calculate activity level
                          const lastEntryDate = employeeEntries.length > 0 
                            ? Math.max(...employeeEntries.map((entry: any) => 
                                new Date(entry.date || entry.createdAt!).getTime()
                              )) 
                            : null;
                          
                          const daysSinceLastActivity = lastEntryDate 
                            ? Math.floor((Date.now() - lastEntryDate) / (1000 * 60 * 60 * 24))
                            : null;

                          let activityStatus = 'inactive';
                          let activityColor = 'bg-gray-500';
                          let activityText = 'No activity';

                          if (daysSinceLastActivity !== null) {
                            if (daysSinceLastActivity === 0) {
                              activityStatus = 'active';
                              activityColor = 'bg-green-500';
                              activityText = 'Active today';
                            } else if (daysSinceLastActivity <= 3) {
                              activityStatus = 'recent';
                              activityColor = 'bg-yellow-500';
                              activityText = `${daysSinceLastActivity} day${daysSinceLastActivity > 1 ? 's' : ''} ago`;
                            } else {
                              activityStatus = 'inactive';
                              activityColor = 'bg-gray-500';
                              activityText = `${daysSinceLastActivity} days ago`;
                            }
                          }

                          // Get competitive position styling
                          const isTop3 = rankIndex < 3;
                          const positionEmoji = rankIndex === 0 ? '👑' : rankIndex === 1 ? '🥈' : rankIndex === 2 ? '🥉' : `#${rankIndex + 1}`;
                          const positionColor = rankIndex === 0 ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20' :
                                              rankIndex === 1 ? 'border-gray-400 bg-gray-50 dark:bg-gray-900/20' :
                                              rankIndex === 2 ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' :
                                              'border-gray-200 dark:border-gray-700';

                          // Calculate performance vs average
                          const teamAvg = rankedEmployees.reduce((sum, e) => sum + e.todayHours, 0) / rankedEmployees.length;
                          const performanceIndicator = todayHours > teamAvg * 1.5 ? '🚀 CRUSHING IT!' :
                                                     todayHours > teamAvg ? '💪 Above Average' :
                                                     todayHours > 0 ? '📈 Getting There' : '⭐ Ready to Start';

                          return (
                            <motion.div
                              key={emp.id}
                              className={`relative border-2 rounded-lg p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-200 ${positionColor} min-h-[220px] sm:min-h-[240px]`}
                              whileHover={{ scale: 1.02, y: -2 }}
                              data-testid={`card-employee-${emp.id}`}
                            >
                              {/* Ranking Badge */}
                              <div className="absolute -top-2 -right-2 z-10">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                                  isTop3 ? 'bg-yellow-500 text-white' : 'bg-blue-500 text-white'
                                }`}>
                                  {isTop3 ? positionEmoji : rankIndex + 1}
                                </div>
                              </div>

                              <div className="flex items-center gap-3 mb-3">
                                <div className="relative">
                                  <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                                    {emp.profilePhoto ? (
                                      <img
                                        src={`/api/profile/photo/${emp.id}?v=${photoVersion}`}
                                        alt={emp.name}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          // Show fallback on error
                                          e.currentTarget.style.display = 'none';
                                          const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                                          if (fallback) fallback.style.display = 'flex';
                                        }}
                                      />
                                    ) : null}
                                    <div 
                                      className="w-full h-full flex items-center justify-center text-white font-semibold"
                                      style={{ display: emp.profilePhoto ? 'none' : 'flex' }}
                                    >
                                      {emp.name.charAt(0).toUpperCase()}
                                    </div>
                                  </div>
                                  <div className={`absolute -top-1 -right-1 w-4 h-4 ${activityColor} rounded-full border-2 border-white dark:border-gray-800`}></div>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <h3 className="font-semibold text-gray-900 dark:text-white truncate" data-testid={`name-${emp.id}`}>
                                      {emp.name}
                                    </h3>
                                    {rankIndex === 0 && <Crown className="h-4 w-4 text-yellow-500" />}
                                  </div>
                                  <p className="text-xs text-gray-500 dark:text-gray-400" data-testid={`department-${emp.id}`}>
                                    {emp.department}
                                  </p>
                                  <p className={`text-xs font-medium ${
                                    performanceIndicator.includes('CRUSHING') ? 'text-green-600' :
                                    performanceIndicator.includes('Above') ? 'text-blue-600' :
                                    performanceIndicator.includes('Getting') ? 'text-orange-600' : 'text-gray-500'
                                  }`}>
                                    {performanceIndicator}
                                  </p>
                                </div>
                              </div>

                              <div className="space-y-3">
                                {/* Activity Status */}
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium text-gray-600 dark:text-gray-300">Status:</span>
                                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                    activityStatus === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                                    activityStatus === 'recent' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                                    'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                                  }`} data-testid={`status-${emp.id}`}>
                                    {activityText}
                                  </span>
                                </div>

                                {/* Today's Hours */}
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium text-gray-600 dark:text-gray-300">Today:</span>
                                  <span className="text-sm font-semibold text-blue-600 dark:text-blue-400" data-testid={`today-hours-${emp.id}`}>
                                    {todayHours.toFixed(1)}h
                                  </span>
                                </div>

                                {/* Monthly Hours */}
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium text-gray-600 dark:text-gray-300">This Month:</span>
                                  <span className="text-sm font-semibold text-purple-600 dark:text-purple-400" data-testid={`monthly-hours-${emp.id}`}>
                                    {monthlyHours.toFixed(1)}h
                                  </span>
                                </div>


                                {/* Monthly Progress Bar */}
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-medium text-gray-600 dark:text-gray-300">Monthly Goal:</span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                      {Math.min(100, Math.round((monthlyHours / 184) * 100))}%
                                    </span>
                                  </div>
                                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                    <motion.div
                                      className="h-2 rounded-full bg-gradient-to-r from-purple-400 to-pink-500"
                                      initial={{ width: 0 }}
                                      animate={{ width: `${Math.min(100, (monthlyHours / 184) * 100)}%` }}
                                      transition={{ duration: 1, delay: 0.4 }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
                  </div>
                );
              })()}
            </div>
          </TabsContent>

          {/* Manager Time Tracking Tab */}
          <TabsContent value="timeTracking" className="mt-6">
            {!selectedEmployee ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <p className="text-muted-foreground">Please select an employee first</p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Quick Activity Buttons */}
                <Card className="mb-6">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="h-5 w-5" />
                      Quick Time Entry
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">Click activity + hours for instant logging</p>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {availableActivities.map((activity) => (
                        <div key={activity} className="border rounded-lg p-4">
                          <h4 className="font-medium text-sm mb-3">{activity}</h4>
                          <div className="flex flex-wrap gap-2">
                            {quickHourOptions.map((hours) => (
                              <Button
                                key={hours}
                                variant="outline"
                                size="sm"
                                onClick={() => handleQuickEntry(activity, hours)}
                                disabled={submitTimeMutation.isPending}
                                className="min-w-[50px]"
                                data-testid={`quick-entry-${activity.replace(/\s+/g, '-').toLowerCase()}-${hours}h`}
                              >
                                {hours}h
                              </Button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>


                {/* Custom Time Entry */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Plus className="h-5 w-5" />
                      Custom Activity
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">For activities not listed above</p>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSubmitTime} className="space-y-4">
                      <div>
                        <Label htmlFor="description">Activity Description</Label>
                        <Input
                          id="description"
                          placeholder="e.g., Special project work"
                          value={timeDescription}
                          onChange={(e) => setTimeDescription(e.target.value)}
                          data-testid="input-custom-description"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="hours">Hours</Label>
                          <Input
                            id="hours"
                            type="number"
                            min="1"
                            max="12"
                            placeholder="4"
                            value={timeHours}
                            onChange={(e) => setTimeHours(e.target.value)}
                            data-testid="input-custom-hours"
                          />
                        </div>
                        <div className="flex items-end">
                          <Button 
                            type="submit" 
                            disabled={submitTimeMutation.isPending || !timeDescription.trim() || !timeHours}
                            className="w-full"
                            data-testid="button-submit-custom"
                          >
                            {submitTimeMutation.isPending ? (
                              <div className="flex items-center space-x-2">
                                <AnimatedLoader type="spinner" size="sm" />
                                <span>Submitting...</span>
                              </div>
                            ) : "Add Entry"}
                          </Button>
                        </div>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </>
            )}

            {/* Recent Time Entries */}
            {(queryEmployeeId || selectedEmployee) && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>
                    My Time Log
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {timeEntries && timeEntries.length > 0 ? (
                    <div className="space-y-3">
                      {timeEntries.slice(0, 10).map((entry, index) => {
                        const todayEntries = timeEntries.filter(e => e.createdAt && isSameDay(e.createdAt, new Date()));
                        const dailyTotal = todayEntries.reduce((sum, e) => sum + e.hours, 0);
                        const dailyProgress = Math.min((dailyTotal / 8) * 100, 100);
                        const isPersonalBest = entry.hours >= Math.max(...timeEntries.map(e => e.hours));
                        
                        return (
                          <TimeEntryStory
                            key={entry.id}
                            entry={{
                              id: entry.id,
                              description: entry.description || '',
                              hours: entry.hours,
                              date: entry.date ? new Date(entry.date).toISOString() : '',
                              createdAt: entry.createdAt ? new Date(entry.createdAt).toISOString() : ''
                            }}
                            dailyProgress={dailyProgress}
                            isPersonalBest={isPersonalBest}
                          >
                            <div className="flex items-center justify-between p-3 border rounded transition-all duration-200">
                              <div className="flex-1">
                                <p className="text-sm" data-testid={`entry-description-${entry.id}`}>
                                  {entry.description}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {entry.createdAt && format(new Date(entry.createdAt), 'MMM dd, h:mm a')}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary" data-testid={`entry-hours-${entry.id}`}>
                                  {entry.hours}h
                                </Badge>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteTimeEntry(entry.id)}
                                  data-testid={`delete-entry-${entry.id}`}
                                  className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950 p-1 h-auto"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </TimeEntryStory>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">
                        No time logged yet. Use Quick Time to start logging!
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* My Tasks Tab */}
          <TabsContent value="myTasks" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Add New Task
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!selectedEmployee ? (
                  <p className="text-muted-foreground text-center py-8">Please select an employee first</p>
                ) : (
                  <form onSubmit={handleSubmitTask} className="space-y-4">
                    <div>
                      <Label htmlFor="taskTitle">Task Title</Label>
                      <Input
                        id="taskTitle"
                        placeholder="e.g., Complete client presentation"
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        data-testid="input-task-title"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="taskDescription">Description (Optional)</Label>
                      <Textarea
                        id="taskDescription"
                        placeholder="Additional details about the task..."
                        value={taskDescription}
                        onChange={(e) => setTaskDescription(e.target.value)}
                        data-testid="input-task-description"
                        rows={2}
                      />
                    </div>
                    <Button 
                      type="submit" 
                      disabled={submitTaskMutation.isPending}
                      data-testid="button-submit-task"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {submitTaskMutation.isPending ? "Creating..." : "Create Task"}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>

            {/* Task List */}
            {selectedEmployee && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>My Tasks</CardTitle>
                </CardHeader>
                <CardContent>
                  {tasks && tasks.length > 0 ? (
                    <div className="space-y-3">
                      {tasks.map((task) => (
                        <div key={task.id} className={`flex items-center justify-between p-3 border rounded transition-all ${
                          favoriteTaskIds.has(task.id!) 
                            ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800' 
                            : ''
                        }`}>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium text-sm" data-testid={`task-title-${task.id}`}>
                                {getTaskDisplayName(task)}
                              </h4>
                              {favoriteTaskIds.has(task.id!) && (
                                <Heart className="h-3 w-3 text-yellow-500 fill-yellow-500" data-testid={`favorite-indicator-${task.id}`} />
                              )}
                            </div>
                            {getTaskDisplayDescription(task) && (
                              <p className="text-xs text-muted-foreground">{getTaskDisplayDescription(task)}</p>
                            )}
                            <p className="text-xs text-muted-foreground">
                              {task.createdAt && format(new Date(task.createdAt), 'MMM dd, yyyy')}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {/* Favorite Button */}
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`h-6 w-6 p-0 transition-colors ${
                                favoriteTaskIds.has(task.id!) 
                                  ? 'text-yellow-500 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20' 
                                  : 'text-gray-400 hover:text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
                              }`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(task.id!);
                              }}
                              disabled={addFavoriteMutation.isPending || removeFavoriteMutation.isPending}
                              data-testid={`button-favorite-${task.id}`}
                            >
                              {(addFavoriteMutation.isPending || removeFavoriteMutation.isPending) ? (
                                <div className="animate-spin h-3 w-3 border border-current border-t-transparent rounded-full" />
                              ) : (
                                <Heart className={`h-3 w-3 ${favoriteTaskIds.has(task.id!) ? 'fill-current' : ''}`} />
                              )}
                            </Button>
                            
                            <Badge 
                              variant={
                                task.status === 'completed' ? 'default' : 
                                task.status === 'in_progress' ? 'secondary' : 'outline'
                              }
                              className={task.status === 'completed' ? 'bg-success text-white' : ''}
                              data-testid={`task-status-${task.id}`}
                            >
                              {task.status}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No tasks yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>


        </Tabs>

        {/* Admin Interface - Only show when logged in as admin */}
        {userRole === 'admin' && (
          <div className="mt-8">
            <Card data-testid="admin-panel">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Admin Panel - User Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Create New User Form */}
                  <div className="border-b pb-6">
                    <h3 className="text-lg font-semibold mb-4">Create New User</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="admin-username">Username/Phone Number</Label>
                        <Input 
                          id="admin-username" 
                          placeholder="Enter username or phone"
                          data-testid="input-admin-username"
                          value={adminFormValues.username}
                          onChange={(e) => setAdminFormValues(prev => ({ ...prev, username: e.target.value }))}
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="admin-fullname">Full Name</Label>
                        <Input 
                          id="admin-fullname" 
                          placeholder="Enter full name"
                          data-testid="input-admin-fullname"
                          value={adminFormValues.fullName}
                          onChange={(e) => setAdminFormValues(prev => ({ ...prev, fullName: e.target.value }))}
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="admin-department">Department</Label>
                        <Input 
                          id="admin-department" 
                          placeholder="Enter department"
                          data-testid="input-admin-department"
                          value={adminFormValues.department}
                          onChange={(e) => setAdminFormValues(prev => ({ ...prev, department: e.target.value }))}
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="admin-group">Group</Label>
                        <select 
                          id="admin-group" 
                          className="w-full h-10 px-3 rounded-md border border-input bg-background"
                          data-testid="select-admin-group"
                          value={adminFormValues.group}
                          onChange={(e) => setAdminFormValues(prev => ({ ...prev, group: e.target.value }))}
                        >
                          <option value="General">General</option>
                          <option value="Management">Management</option>
                          <option value="Development">Development</option>
                          <option value="Design">Design</option>
                          <option value="Marketing">Marketing</option>
                        </select>
                      </div>
                    </div>
                    
                    <Button 
                      className="mt-4"
                      data-testid="button-create-user"
                      variant={editingUserId ? "secondary" : "default"}
                      onClick={async () => {
                        const { username, fullName, department, group } = adminFormValues;
                        
                        if (username && fullName && department) {
                          try {
                            if (editingUserId) {
                              // Update existing user
                              const updateResponse = await fetch(`/api/admin/users/${editingUserId}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                credentials: 'include',
                                body: JSON.stringify({
                                  name: fullName,
                                  phoneNumber: username,
                                  department: department,
                                  isActive: true
                                })
                              });

                              if (updateResponse.ok) {
                                toast({
                                  title: "User Updated",
                                  description: `${fullName} has been updated successfully.`
                                });
                                
                                // Reset form and edit state
                                setAdminFormValues({
                                  username: '',
                                  fullName: '',
                                  department: '',
                                  group: 'General'
                                });
                                setEditingUserId(null);
                                
                                // Refresh the employee list
                                queryClient.invalidateQueries({ queryKey: ['api', 'admin', 'users'] });
                              } else {
                                throw new Error('Failed to update user');
                              }
                            } else {
                            // Create employee first
                            const employeeResponse = await fetch('/api/admin/users', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              credentials: 'include',
                              body: JSON.stringify({
                                name: fullName,
                                phoneNumber: username,
                                department,
                                isActive: true
                              })
                            });

                            if (employeeResponse.ok) {
                              // Invalidate and refetch the admin employees cache
                              queryClient.invalidateQueries({ queryKey: ['api', 'admin', 'users'] });
                              
                              toast({
                                title: "User Created",
                                description: `User "${fullName}" created successfully in ${group} group!`,
                              });
                              
                              // Clear form using React state
                              setAdminFormValues({
                                username: '',
                                fullName: '',
                                department: '',
                                group: 'General'
                              });
                            } else {
                              toast({
                                title: "Error",
                                description: "Failed to create user. Please try again.",
                                variant: "destructive",
                              });
                            }
                            } // Close the else block
                          } catch (error) {
                            toast({
                              title: "Error",
                              description: "Network error. Please try again.",
                              variant: "destructive",
                            });
                          }
                        } else {
                          toast({
                            title: "Error",
                            description: "Username, full name, and department are required",
                            variant: "destructive",
                          });
                        }
                      }}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {editingUserId ? 'Update User' : 'Create User'}
                    </Button>
                  </div>
                  
                  {/* Existing Users List */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Manage Existing Users</h3>
                    <div className="space-y-4">
                      {!adminEmployees ? (
                        <div className="text-center py-4">Loading users...</div>
                      ) : adminEmployees.length > 0 ? (
                        <div className="border rounded-lg overflow-x-auto">
                          <table className="w-full min-w-[600px]">
                            <thead className="bg-muted">
                              <tr>
                                <th className="p-2 text-left text-sm">Name</th>
                                <th className="p-2 text-left text-sm">Phone</th>
                                <th className="p-2 text-left text-sm">Department</th>
                                <th className="p-2 text-left text-sm">Status</th>
                                <th className="p-2 text-left text-sm">Last Login</th>
                                <th className="p-2 text-left text-sm min-w-[120px]">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {adminEmployees.map((employee) => (
                                <tr key={employee.id} className="border-t">
                                  <td className="p-2 text-sm font-medium" data-testid={`text-user-name-${employee.id}`}>{employee.name}</td>
                                  <td className="p-2 text-sm" data-testid={`text-user-phone-${employee.id}`}>{employee.phoneNumber}</td>
                                  <td className="p-2 text-sm" data-testid={`text-user-department-${employee.id}`}>{employee.department}</td>
                                  <td className="p-2">
                                    <Badge variant={employee.isActive ? "default" : "secondary"} data-testid={`status-user-${employee.id}`}>
                                      {employee.isActive ? "Active" : "Inactive"}
                                    </Badge>
                                  </td>
                                  <td className="p-2 text-sm" data-testid={`text-user-lastlogin-${employee.id}`}>
                                    {(employee as any).lastLoginAt ? (
                                      <span className="text-green-600 dark:text-green-400">
                                        {new Date((employee as any).lastLoginAt).toLocaleDateString('en-US', {
                                          month: 'short',
                                          day: 'numeric',
                                          hour: '2-digit',
                                          minute: '2-digit'
                                        })}
                                      </span>
                                    ) : (
                                      <span className="text-gray-400">Never</span>
                                    )}
                                  </td>
                                  <td className="p-2">
                                    <div className="flex gap-1">
                                      <Button 
                                        size="sm" 
                                        variant="outline"
                                        className="text-xs px-2 py-1"
                                        data-testid={`button-edit-user-${employee.id}`}
                                        onClick={() => {
                                          // Populate form with user data for editing
                                          setAdminFormValues({
                                            username: employee.phoneNumber || '',
                                            fullName: employee.name,
                                            department: employee.department,
                                            group: 'General' // Default group since we don't store this in employee
                                          });
                                          setEditingUserId(employee.id);
                                          toast({
                                            title: "Edit Mode",
                                            description: "Form populated with user data. Update fields if needed and click Update User to save."
                                          });
                                        }}
                                      >
                                        Edit
                                      </Button>
                                      <Button 
                                        size="sm" 
                                        variant="destructive"
                                        className="text-xs px-2 py-1"
                                        data-testid={`button-delete-user-${employee.id}`}
                                        onClick={() => {
                                          if (window.confirm(`Are you sure you want to delete ${employee.name}? This action cannot be undone.`)) {
                                            deleteUserMutation.mutate(employee.id);
                                          }
                                        }}
                                      >
                                        Delete
                                      </Button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          No users found. Create your first user above.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
      
      {/* Delete Time Entry Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Confirm Delete
            </DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              Are you sure you want to delete this time entry? This action cannot be undone.
            </p>
          </div>
          
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={cancelDelete}
              data-testid="button-cancel-delete"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteTimeMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteTimeMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Entry
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Time Entry Dialog */}
      <Dialog open={!!editingTimeEntryId} onOpenChange={(open) => !open && cancelEditTimeEntry()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5 text-blue-500" />
              Edit Time Entry
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-hours">Hours *</Label>
              <Input
                id="edit-hours"
                type="number"
                step="0.25"
                min="0"
                max="24"
                value={editTimeEntryData.hours}
                onChange={(e) => setEditTimeEntryData(prev => ({
                  ...prev,
                  hours: parseFloat(e.target.value) || 0
                }))}
                data-testid="input-edit-hours"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-description">Description *</Label>
              <Textarea
                id="edit-description"
                value={editTimeEntryData.description}
                onChange={(e) => setEditTimeEntryData(prev => ({
                  ...prev,
                  description: e.target.value
                }))}
                placeholder="What did you work on?"
                rows={3}
                data-testid="textarea-edit-description"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-activity">Activity</Label>
              <Input
                id="edit-activity"
                value={editTimeEntryData.activity}
                onChange={(e) => setEditTimeEntryData(prev => ({
                  ...prev,
                  activity: e.target.value
                }))}
                placeholder="Activity name"
                data-testid="input-edit-activity"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-group">Group</Label>
              <Input
                id="edit-group"
                value={editTimeEntryData.group}
                onChange={(e) => setEditTimeEntryData(prev => ({
                  ...prev,
                  group: e.target.value
                }))}
                placeholder="Group name"
                data-testid="input-edit-group"
              />
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={cancelEditTimeEntry}
              data-testid="button-cancel-edit"
            >
              Cancel
            </Button>
            <Button
              onClick={saveEditTimeEntry}
              disabled={updateTimeEntryMutation.isPending || editTimeEntryData.hours <= 0 || !editTimeEntryData.description.trim()}
              data-testid="button-save-edit"
            >
              {updateTimeEntryMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Profile Modal */}
      <Dialog open={showProfileModal} onOpenChange={setShowProfileModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              My Profile
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Profile Photo Section */}
            <div className="text-center space-y-4">
              <div className="mx-auto w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-2 border-dashed border-gray-300">
                {currentEmployee?.profilePhoto ? (
                  <img
                    src={`/api/profile/photo/${currentEmployee.id}?v=${photoVersion}`}
                    alt="Profile"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      console.log('Profile photo failed to load for employee:', currentEmployee.id);
                      // Hide the image and show fallback
                      e.currentTarget.style.display = 'none';
                      const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                      if (fallback) fallback.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div 
                  className="w-full h-full flex items-center justify-center text-gray-400 text-2xl font-bold"
                  style={{ display: currentEmployee?.profilePhoto ? 'none' : 'flex' }}
                >
                  {currentEmployee?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              </div>
              
              <ObjectUploader
                maxFileSize={5 * 1024 * 1024} // 5MB
                onGetUploadParameters={async () => {
                  const uploadParams = await profilePhotoUploadMutation.mutateAsync();
                  return {
                    method: uploadParams.method as 'PUT' | 'POST',
                    url: uploadParams.url,
                    directUpload: uploadParams.directUpload,
                    objectKey: uploadParams.objectKey
                  };
                }}
                onComplete={async (result) => {
                  // Direct upload handles everything, just show success and refresh data
                  toast({
                    title: "Photo Updated",
                    description: "Profile photo has been updated successfully."
                  });
                  
                  // Update photo version to force cache refresh
                  setPhotoVersion(Date.now());
                  
                  // Force immediate refresh of employee data
                  await queryClient.invalidateQueries({ queryKey: ['/api/employees'] });
                  await queryClient.refetchQueries({ queryKey: ['/api/employees'] });
                  
                  setShowProfileModal(false);
                }}
              >
                <Button
                  variant="outline"
                  disabled={profilePhotoUploadMutation.isPending}
                  data-testid="button-upload-photo"
                >
                  {profilePhotoUploadMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Photo
                    </>
                  )}
                </Button>
              </ObjectUploader>
            </div>
            
            {/* Employee Info */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="profile-name">Full Name *</Label>
                <Input
                  id="profile-name"
                  value={currentEmployee?.name || ''}
                  disabled
                  className="bg-gray-50"
                  data-testid="input-profile-name"
                />
              </div>
              
              <div>
                <Label htmlFor="profile-department">Department</Label>
                <Input
                  id="profile-department"
                  value={currentEmployee?.department || ''}
                  disabled
                  className="bg-gray-50"
                  data-testid="input-profile-department"
                />
              </div>
              
              <div>
                <Label htmlFor="profile-phone">Phone Number</Label>
                <Input
                  id="profile-phone"
                  value={currentEmployee?.phoneNumber || ''}
                  disabled
                  className="bg-gray-50"
                  data-testid="input-profile-phone"
                />
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowProfileModal(false)}
              data-testid="button-profile-close"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  // Return the main content when logged in
  return renderMainContent();
}
