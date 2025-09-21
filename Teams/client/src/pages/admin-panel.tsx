import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { User, Plus, Edit, Trash2, LogOut, Users, ClipboardList, Filter, AlertTriangle, Building2 } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { queryKeys, invalidationHelpers } from "@/lib/queryKeys";
import type { Employee, Todo, Department } from "@shared/schema";
import { insertTodoSchema, insertDepartmentSchema } from "@shared/schema";

export default function AdminPanel() {
  const { logout } = useAuth();
  const { toast } = useToast();
  
  // User Management Form state
  const [formValues, setFormValues] = useState({
    phoneNumber: '',
    fullName: '',
    department: '',
    group: 'Junior Associate'
  });
  
  // Edit state
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  
  // Todo Management State
  const [todoFormValues, setTodoFormValues] = useState({
    name: '',
    department: '',
    description: '',
    estimatedHours: ''
  });
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All Departments');
  const [activeTab, setActiveTab] = useState<string>("users");

  // Department Management State
  const [departmentFormValues, setDepartmentFormValues] = useState({
    name: '',
    description: ''
  });
  const [editingDepartmentId, setEditingDepartmentId] = useState<string | null>(null);

  // Fetch all employees
  const { data: employees, isLoading: employeesLoading, error: employeesError } = useQuery({
    queryKey: queryKeys.api.admin.users.all
  });

  // Fetch all todos with department filter
  const { data: todos, isLoading: todosLoading, error: todosError } = useQuery({
    queryKey: selectedDepartment && selectedDepartment !== 'All Departments' 
      ? queryKeys.api.admin.todos.department(selectedDepartment)
      : queryKeys.api.admin.todos.all,
    enabled: true
  });


  // Fetch all departments
  const { data: departments, isLoading: departmentsLoading, error: departmentsError } = useQuery({
    queryKey: queryKeys.api.admin.departments.all
  });

  // Use authoritative departments from /api/departments endpoint
  const activeDepartments = Array.isArray(departments) 
    ? departments
        .filter((dept: Department) => dept.active)
        .map((dept: Department) => dept.name)
        .sort()
    : [];
  
  // Department arrays for different use cases
  const filterDepartments = ['All Departments', ...activeDepartments]; // For filtering
  const actualDepartments = activeDepartments; // For creation forms (only active departments)

  // Create employee mutation
  const createEmployeeMutation = useMutation({
    mutationFn: async (employeeData: typeof formValues) => {
      const response = await apiRequest('POST', '/api/admin/users', {
        name: employeeData.fullName,
        phoneNumber: employeeData.phoneNumber,
        department: employeeData.department,
        designation: employeeData.group,
        isActive: true
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Employee Added",
        description: "New employee has been successfully created."
      });
      setFormValues({ phoneNumber: '', fullName: '', department: '', group: 'Junior Associate' });
      // CRITICAL: Cascade invalidation for employee changes
      invalidationHelpers.invalidateAfterEmployeeChange(queryClient);
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes('401') 
        ? 'Authentication required. Please log in again.'
        : error.message.includes('403')
        ? 'Access denied. Admin privileges required.'
        : 'Failed to create employee. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      console.error('Create employee error:', error);
    }
  });

  // Update employee mutation
  const updateEmployeeMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: typeof formValues }) => {
      const response = await apiRequest('PUT', `/api/admin/users/${id}`, {
        name: data.fullName,
        phoneNumber: data.phoneNumber,
        department: data.department,
        designation: data.group,
        isActive: true
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Employee Updated",
        description: "Employee information has been updated successfully."
      });
      setFormValues({ phoneNumber: '', fullName: '', department: '', group: 'Junior Associate' });
      setEditingUserId(null);
      // CRITICAL: Cascade invalidation for employee changes
      invalidationHelpers.invalidateAfterEmployeeChange(queryClient);
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes('401') 
        ? 'Authentication required. Please log in again.'
        : error.message.includes('403')
        ? 'Access denied. Admin privileges required.'
        : 'Failed to update employee. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      console.error('Update employee error:', error);
    }
  });

  // Delete employee mutation
  const deleteEmployeeMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest('DELETE', `/api/admin/users/${id}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Employee Deleted",
        description: "Employee has been removed successfully."
      });
      // CRITICAL: Cascade invalidation for employee changes
      invalidationHelpers.invalidateAfterEmployeeChange(queryClient);
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes('401') 
        ? 'Authentication required. Please log in again.'
        : error.message.includes('403')
        ? 'Access denied. Admin privileges required.'
        : 'Failed to delete employee. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      console.error('Delete employee error:', error);
    }
  });

  // Create todo mutation
  const createTodoMutation = useMutation({
    mutationFn: async (todoData: typeof todoFormValues) => {
      const validatedData = insertTodoSchema.parse({
        name: todoData.name,
        department: todoData.department,
        description: todoData.description,
        estimatedHours: todoData.estimatedHours ? parseInt(todoData.estimatedHours, 10) : null,
        active: true
      });
      
      const response = await apiRequest('POST', '/api/admin/todos', validatedData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Todo Created",
        description: "New todo has been successfully created."
      });
      setTodoFormValues({ name: '', department: '', description: '', estimatedHours: '' });
      // CRITICAL: Cascade invalidation for todo changes (fixes retrospective effects)
      invalidationHelpers.invalidateAfterTodoChange(queryClient);
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes('401') 
        ? 'Authentication required. Please log in again.'
        : error.message.includes('403')
        ? 'Access denied. Admin privileges required.'
        : 'Failed to create todo. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      console.error('Create todo error:', error);
    }
  });

  // Update todo mutation
  const updateTodoMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: typeof todoFormValues & { active?: boolean } }) => {
      const validatedData = insertTodoSchema.partial().parse({
        name: data.name,
        department: data.department,
        description: data.description,
        estimatedHours: data.estimatedHours ? parseInt(data.estimatedHours, 10) : null,
        active: data.active
      });
      
      const response = await apiRequest('PATCH', `/api/admin/todos/${id}`, validatedData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Todo Updated",
        description: "Todo has been updated successfully."
      });
      setTodoFormValues({ name: '', department: '', description: '', estimatedHours: '' });
      setEditingTodoId(null);
      // CRITICAL: Cascade invalidation for todo changes (fixes retrospective effects)
      invalidationHelpers.invalidateAfterTodoChange(queryClient);
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes('401') 
        ? 'Authentication required. Please log in again.'
        : error.message.includes('403')
        ? 'Access denied. Admin privileges required.'
        : 'Failed to update todo. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      console.error('Update todo error:', error);
    }
  });

  // Toggle todo active status mutation
  const toggleTodoActiveMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string, active: boolean }) => {
      const response = await apiRequest('PATCH', `/api/admin/todos/${id}`, { active });
      return response.json();
    },
    onSuccess: (_, { active }) => {
      toast({
        title: active ? "Todo Activated" : "Todo Deactivated",
        description: `Todo template has been ${active ? 'activated' : 'deactivated'} successfully.`
      });
      // CRITICAL: Cascade invalidation for todo changes (fixes retrospective effects)
      invalidationHelpers.invalidateAfterTodoChange(queryClient);
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes('401') 
        ? 'Authentication required. Please log in again.'
        : error.message.includes('403')
        ? 'Access denied. Admin privileges required.'
        : 'Failed to update todo status. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      console.error('Toggle todo active error:', error);
    }
  });

  // Delete todo mutation
  const deleteTodoMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest('DELETE', `/api/admin/todos/${id}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Todo Deleted",
        description: "Todo has been removed successfully."
      });
      // CRITICAL: Cascade invalidation for todo changes (fixes retrospective effects)
      invalidationHelpers.invalidateAfterTodoChange(queryClient);
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes('401') 
        ? 'Authentication required. Please log in again.'
        : error.message.includes('403')
        ? 'Access denied. Admin privileges required.'
        : 'Failed to delete todo. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      console.error('Delete todo error:', error);
    }
  });


  // Create department mutation
  const createDepartmentMutation = useMutation({
    mutationFn: async (departmentData: typeof departmentFormValues) => {
      const validatedData = insertDepartmentSchema.parse({
        name: departmentData.name,
        description: departmentData.description,
        active: true
      });
      
      const response = await apiRequest('POST', '/api/departments', validatedData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Department Created",
        description: "New department has been successfully created."
      });
      setDepartmentFormValues({ name: '', description: '' });
      invalidationHelpers.invalidateAfterDepartmentChange(queryClient);
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes('401') 
        ? 'Authentication required. Please log in again.'
        : error.message.includes('403')
        ? 'Access denied. Admin privileges required.'
        : 'Failed to create department. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      console.error('Create department error:', error);
    }
  });

  // Update department mutation
  const updateDepartmentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: typeof departmentFormValues }) => {
      const validatedData = insertDepartmentSchema.partial().parse({
        name: data.name,
        description: data.description
      });
      
      const response = await apiRequest('PATCH', `/api/departments/${id}`, validatedData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Department Updated",
        description: "Department has been updated successfully."
      });
      setDepartmentFormValues({ name: '', description: '' });
      setEditingDepartmentId(null);
      invalidationHelpers.invalidateAfterDepartmentChange(queryClient);
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes('401') 
        ? 'Authentication required. Please log in again.'
        : error.message.includes('403')
        ? 'Access denied. Admin privileges required.'
        : 'Failed to update department. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      console.error('Update department error:', error);
    }
  });

  // Delete department mutation
  const deleteDepartmentMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest('DELETE', `/api/departments/${id}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Department Deleted",
        description: "Department has been removed successfully."
      });
      invalidationHelpers.invalidateAfterDepartmentChange(queryClient);
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes('401') 
        ? 'Authentication required. Please log in again.'
        : error.message.includes('403')
        ? 'Access denied. Admin privileges required.'
        : 'Failed to delete department. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
      console.error('Delete department error:', error);
    }
  });

  const handleSubmit = async () => {
    const { phoneNumber, fullName, department } = formValues;
    
    if (!phoneNumber || !fullName || !department) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    if (editingUserId) {
      updateEmployeeMutation.mutate({ id: editingUserId, data: formValues });
    } else {
      createEmployeeMutation.mutate(formValues);
    }
  };

  const handleEdit = (employee: Employee) => {
    setFormValues({
      phoneNumber: employee.phoneNumber,
      fullName: employee.name,
      department: employee.department,
      group: employee.designation || 'Junior Associate'
    });
    setEditingUserId(employee.id);
  };

  const handleCancel = () => {
    setFormValues({ phoneNumber: '', fullName: '', department: '', group: 'Junior Associate' });
    setEditingUserId(null);
  };

  // Todo form handlers
  const handleTodoSubmit = async () => {
    const { name, department } = todoFormValues;
    
    if (!name || !department) {
      toast({
        title: "Missing Information",
        description: "Please fill in todo name and department.",
        variant: "destructive"
      });
      return;
    }

    // Validate department is not the filter sentinel value
    if (department === 'All Departments') {
      toast({
        title: "Invalid Department",
        description: "Please enter a specific department name, not 'All Departments'.",
        variant: "destructive"
      });
      return;
    }

    if (editingTodoId) {
      updateTodoMutation.mutate({ id: editingTodoId, data: todoFormValues });
    } else {
      createTodoMutation.mutate(todoFormValues);
    }
  };

  const handleTodoEdit = (todo: Todo) => {
    setTodoFormValues({
      name: todo.name,
      department: todo.department,
      description: todo.description || '',
      estimatedHours: todo.estimatedHours?.toString() || ''
    });
    setEditingTodoId(todo.id);
  };

  const handleEditFromOverview = (todo: Todo) => {
    // Fill the form with todo data
    setTodoFormValues({
      name: todo.name,
      department: todo.department,
      description: todo.description || '',
      estimatedHours: todo.estimatedHours?.toString() || ''
    });
    setEditingTodoId(todo.id);
    
    // Switch to Department Todos tab using React state
    setActiveTab("todos");
  };

  const handleTodoCancel = () => {
    setTodoFormValues({ name: '', department: '', description: '', estimatedHours: '' });
    setEditingTodoId(null);
  };


  // Department form handlers
  const handleDepartmentSubmit = async () => {
    const { name } = departmentFormValues;
    
    if (!name) {
      toast({
        title: "Missing Information",
        description: "Please fill in department name.",
        variant: "destructive"
      });
      return;
    }

    if (editingDepartmentId) {
      updateDepartmentMutation.mutate({ id: editingDepartmentId, data: departmentFormValues });
    } else {
      createDepartmentMutation.mutate(departmentFormValues);
    }
  };

  const handleDepartmentEdit = (department: Department) => {
    setDepartmentFormValues({
      name: department.name,
      description: department.description || ''
    });
    setEditingDepartmentId(department.id);
  };

  const handleDepartmentCancel = () => {
    setDepartmentFormValues({ name: '', description: '' });
    setEditingDepartmentId(null);
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out."
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  Admin Panel
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  User Management System
                </p>
              </div>
            </div>
            
            <Button
              onClick={handleLogout}
              variant="outline"
              size="sm"
              className="gap-2"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="users" data-testid="tab-users">
              <Users className="w-4 h-4 mr-2" />
              User Management
            </TabsTrigger>
            <TabsTrigger value="departments" data-testid="tab-departments">
              <Building2 className="w-4 h-4 mr-2" />
              Departments
            </TabsTrigger>
            <TabsTrigger value="todos" data-testid="tab-todos">
              <ClipboardList className="w-4 h-4 mr-2" />
              Todo Templates
            </TabsTrigger>
            <TabsTrigger value="overview" data-testid="tab-overview">
              <Filter className="w-4 h-4 mr-2" />
              Browse Templates
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Add/Edit User Form */}
              <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                {editingUserId ? 'Edit Employee' : 'Add New Employee'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="Enter phone number"
                  value={formValues.phoneNumber}
                  onChange={(e) => setFormValues(prev => ({ ...prev, phoneNumber: e.target.value }))}
                  data-testid="input-phone"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter full name"
                  value={formValues.fullName}
                  onChange={(e) => setFormValues(prev => ({ ...prev, fullName: e.target.value }))}
                  data-testid="input-name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="department">Department *</Label>
                <Input
                  id="department"
                  placeholder="Enter department"
                  value={formValues.department}
                  onChange={(e) => setFormValues(prev => ({ ...prev, department: e.target.value }))}
                  data-testid="input-department"
                  list="employee-departments-datalist"
                />
                <datalist id="employee-departments-datalist">
                  {actualDepartments.map(dept => (
                    <option key={dept} value={dept} />
                  ))}
                </datalist>
                {actualDepartments.length > 0 && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Active departments: {actualDepartments.slice(0, 3).join(', ')}
                    {actualDepartments.length > 3 && ` and ${actualDepartments.length - 3} more...`}
                  </p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="group">Designation</Label>
                <select
                  id="group"
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                  value={formValues.group}
                  onChange={(e) => setFormValues(prev => ({ ...prev, group: e.target.value }))}
                  data-testid="select-group"
                >
                  <option value="Partner">Partner</option>
                  <option value="HR">HR</option>
                  <option value="Manager">Manager</option>
                  <option value="Assistant Manager">Assistant Manager</option>
                  <option value="Senior Associate">Senior Associate</option>
                  <option value="Junior Associate">Junior Associate</option>
                  <option value="Executive Associate">Executive Associate</option>
                  <option value="Admin Team">Admin Team</option>
                  <option value="Article Trainee">Article Trainee</option>
                </select>
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button
                  onClick={handleSubmit}
                  disabled={createEmployeeMutation.isPending || updateEmployeeMutation.isPending}
                  className="flex-1"
                  data-testid="button-submit"
                >
                  {editingUserId ? 'Update Employee' : 'Add Employee'}
                </Button>
                
                {editingUserId && (
                  <Button
                    onClick={handleCancel}
                    variant="outline"
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Employee List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Employee List ({Array.isArray(employees) ? employees.length : 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {employeesLoading ? (
                <div className="text-center py-8 text-gray-500">
                  Loading employees...
                </div>
              ) : employeesError ? (
                <div className="text-center py-8 space-y-2">
                  <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
                  <p className="text-red-600 dark:text-red-400">Failed to load employees</p>
                  <p className="text-sm text-gray-500">{employeesError.message}</p>
                </div>
              ) : Array.isArray(employees) && employees.length > 0 ? (
                <div className="space-y-3">
                  {employees.map((employee: Employee) => (
                    <div key={employee.id} className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-700">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <h3 className="font-medium text-gray-900 dark:text-white" data-testid={`text-name-${employee.id}`}>
                            {employee.name}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400" data-testid={`text-phone-${employee.id}`}>
                            📱 {employee.phoneNumber}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400" data-testid={`text-department-${employee.id}`}>
                            🏢 {employee.department}
                          </p>
                          <div className="flex items-center gap-2">
                            <Badge variant={employee.isActive ? "default" : "secondary"} data-testid={`status-${employee.id}`}>
                              {employee.isActive ? "Active" : "Inactive"}
                            </Badge>
                            {(employee as any).lastLoginAt ? (
                              <span className="text-xs text-green-600 dark:text-green-400" data-testid={`last-login-${employee.id}`}>
                                Last login: {new Date((employee as any).lastLoginAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400" data-testid={`last-login-${employee.id}`}>
                                Never logged in
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(employee)}
                            data-testid={`button-edit-${employee.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-red-600 hover:text-red-700"
                                data-testid={`button-delete-${employee.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Employee</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete {employee.name}? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteEmployeeMutation.mutate(employee.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                  data-testid={`confirm-delete-${employee.id}`}
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No employees found. Add your first employee using the form.
                </div>
              )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="departments" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Add/Edit Department Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  {editingDepartmentId ? 'Edit Department' : 'Add New Department'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="dept-name">Department Name *</Label>
                  <Input
                    id="dept-name"
                    placeholder="Enter department name"
                    value={departmentFormValues.name}
                    onChange={(e) => setDepartmentFormValues(prev => ({ ...prev, name: e.target.value }))}
                    data-testid="input-dept-name"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="dept-description">Description</Label>
                  <Input
                    id="dept-description"
                    placeholder="Enter department description (optional)"
                    value={departmentFormValues.description}
                    onChange={(e) => setDepartmentFormValues(prev => ({ ...prev, description: e.target.value }))}
                    data-testid="input-dept-description"
                  />
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleDepartmentSubmit}
                    disabled={createDepartmentMutation.isPending || updateDepartmentMutation.isPending}
                    className="flex-1"
                    data-testid="button-dept-submit"
                  >
                    {editingDepartmentId ? 'Update Department' : 'Add Department'}
                  </Button>
                  
                  {editingDepartmentId && (
                    <Button
                      onClick={handleDepartmentCancel}
                      variant="outline"
                      data-testid="button-dept-cancel"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Departments List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="w-5 h-5" />
                  Departments ({Array.isArray(departments) ? departments.length : 0})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {departmentsLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800 rounded-md animate-pulse" />
                    ))}
                  </div>
                ) : departmentsError ? (
                  <div className="text-center py-8">
                    <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      Failed to Load Departments
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      There was an error loading the departments. Please try refreshing the page.
                    </p>
                  </div>
                ) : Array.isArray(departments) && departments.length > 0 ? (
                  <div className="space-y-3">
                    {departments.map((department: Department) => (
                      <div 
                        key={department.id} 
                        className="flex items-center justify-between p-4 border rounded-lg hover-elevate"
                        data-testid={`dept-item-${department.id}`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <div>
                              <h3 className="font-semibold text-gray-900 dark:text-white">
                                {department.name}
                              </h3>
                              {department.description && (
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {department.description}
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant={department.active ? "default" : "secondary"}>
                                  {department.active ? 'Active' : 'Inactive'}
                                </Badge>
                                {department.createdAt && (
                                  <span className="text-xs text-gray-500">
                                    Created: {new Date(department.createdAt).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            onClick={() => handleDepartmentEdit(department)}
                            variant="outline"
                            size="sm"
                            className="gap-1"
                            data-testid={`edit-dept-${department.id}`}
                          >
                            <Edit className="w-3 h-3" />
                            Edit
                          </Button>
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant={department.active ? "destructive" : "default"}
                                size="sm"
                                className="gap-1"
                                data-testid={`toggle-dept-${department.id}`}
                              >
                                <Trash2 className="w-3 h-3" />
                                {department.active ? "Deactivate" : "Activate"}
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {department.active ? "Deactivate" : "Activate"} Department
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {department.active 
                                    ? `Are you sure you want to deactivate "${department.name}"? This will hide it from selection lists but preserve all data. You can reactivate it later.`
                                    : `Are you sure you want to activate "${department.name}"? This will make it available in selection lists again.`
                                  }
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteDepartmentMutation.mutate(department.id)}
                                  className={department.active ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"}
                                  data-testid={`confirm-toggle-dept-${department.id}`}
                                >
                                  {department.active ? "Deactivate" : "Activate"}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No departments found. Add your first department using the form.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="todos" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Add/Edit Todo Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  {editingTodoId ? 'Edit Todo Template' : 'Create Todo Template'}
                </CardTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {editingTodoId ? 'Update this todo template that employees can use' : 'Create a new todo template for employees to use in this department'}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="todo-name">Template Name *</Label>
                  <Input
                    id="todo-name"
                    placeholder="e.g. Weekly Report, Client Meeting, Code Review"
                    value={todoFormValues.name}
                    onChange={(e) => setTodoFormValues(prev => ({ ...prev, name: e.target.value }))}
                    data-testid="input-todo-name"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="todo-department">Department *</Label>
                  <Select 
                    value={todoFormValues.department} 
                    onValueChange={(value) => setTodoFormValues(prev => ({ ...prev, department: value }))}
                  >
                    <SelectTrigger data-testid="select-todo-department">
                      <SelectValue placeholder="Select a department" />
                    </SelectTrigger>
                    <SelectContent>
                      {actualDepartments.map(dept => (
                        <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {actualDepartments.length === 0 && (
                    <p className="text-xs text-orange-600 dark:text-orange-400">
                      ⚠️ No active departments found. Please create a department first.
                    </p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="todo-description">Template Description</Label>
                  <Input
                    id="todo-description"
                    placeholder="Describe what this todo template is for (optional)"
                    value={todoFormValues.description}
                    onChange={(e) => setTodoFormValues(prev => ({ ...prev, description: e.target.value }))}
                    data-testid="input-todo-description"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="todo-estimated-hours">Estimated Hours</Label>
                  <Input
                    id="todo-estimated-hours"
                    type="number"
                    placeholder="Enter estimated hours (optional)"
                    value={todoFormValues.estimatedHours}
                    onChange={(e) => setTodoFormValues(prev => ({ ...prev, estimatedHours: e.target.value }))}
                    data-testid="input-todo-estimated-hours"
                    min="0"
                    step="1"
                  />
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleTodoSubmit}
                    disabled={createTodoMutation.isPending || updateTodoMutation.isPending}
                    className="flex-1"
                    data-testid="button-todo-submit"
                  >
                    {editingTodoId ? 'Update Template' : 'Create Template'}
                  </Button>
                  
                  {editingTodoId && (
                    <Button
                      onClick={handleTodoCancel}
                      variant="outline"
                      data-testid="button-todo-cancel"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Todos List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardList className="w-5 h-5" />
                  Todo Templates ({todos?.length || 0})
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                    <SelectTrigger className="w-48" data-testid="filter-department">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {filterDepartments.map(dept => (
                        <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {todosLoading ? (
                  <div className="text-center py-8 text-gray-500">
                    Loading todos...
                  </div>
                ) : todosError ? (
                  <div className="text-center py-8 space-y-2">
                    <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
                    <p className="text-red-600 dark:text-red-400">Failed to load todos</p>
                    <p className="text-sm text-gray-500">{todosError.message}</p>
                  </div>
                ) : todos && todos.length > 0 ? (
                  <div className="space-y-3">
                    {todos.map((todo) => (
                      <div key={todo.id} className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-700">
                        <div className="flex justify-between items-start">
                          <div className="space-y-1 flex-1">
                            <h3 className="font-medium text-gray-900 dark:text-white" data-testid={`todo-name-${todo.id}`}>
                              {todo.name}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400" data-testid={`todo-department-${todo.id}`}>
                              🏢 {todo.department}
                            </p>
                            {todo.description && (
                              <p className="text-sm text-gray-600 dark:text-gray-400" data-testid={`todo-description-${todo.id}`}>
                                📝 {todo.description}
                              </p>
                            )}
                            {todo.estimatedHours && (
                              <p className="text-sm text-gray-600 dark:text-gray-400" data-testid={`todo-hours-${todo.id}`}>
                                ⏰ Estimated: {todo.estimatedHours} hours
                              </p>
                            )}
                            <div className="flex items-center gap-2">
                              <Badge variant={todo.active ? "default" : "secondary"} data-testid={`todo-status-${todo.id}`}>
                                {todo.active ? "Active Template" : "Inactive Template"}
                              </Badge>
                            </div>
                          </div>
                          
                          <div className="flex gap-2 ml-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleTodoEdit(todo)}
                              data-testid={`button-edit-todo-${todo.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant={todo.active ? "destructive" : "default"}
                                  className="gap-1"
                                  data-testid={`button-toggle-todo-${todo.id}`}
                                >
                                  {todo.active ? (
                                    <>
                                      <Trash2 className="w-4 h-4" />
                                      Deactivate
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="w-4 h-4" />
                                      Activate
                                    </>
                                  )}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    {todo.active ? "Deactivate" : "Activate"} Todo Template
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    {todo.active 
                                      ? `Are you sure you want to deactivate "${todo.name}"? This will hide it from active template lists but preserve all historical data. You can reactivate it later.`
                                      : `Are you sure you want to activate "${todo.name}"? This will make it available in active template lists again.`
                                    }
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => toggleTodoActiveMutation.mutate({ id: todo.id, active: !todo.active })}
                                    className={todo.active ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"}
                                    data-testid={`confirm-toggle-todo-${todo.id}`}
                                  >
                                    {todo.active ? "Deactivate" : "Activate"}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No todo templates found. Create your first template using the form above.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Todo Templates Browser Tab */}
        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-5 h-5" />
                Browse All Todo Templates
              </CardTitle>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                View all todo templates organized by department
              </p>
            </CardHeader>
            <CardContent>
              {todosLoading ? (
                <div className="text-center py-8 text-gray-500">
                  Loading todos...
                </div>
              ) : todosError ? (
                <div className="text-center py-8 space-y-2">
                  <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
                  <p className="text-red-600 dark:text-red-400">Failed to load todos</p>
                  <p className="text-sm text-gray-500">{todosError.message}</p>
                </div>
              ) : todos && todos.length > 0 ? (
                <div className="space-y-6">
                  {/* Group todos by department */}
                  {Object.entries(
                    todos
                      .filter(todo => todo.active) // Only show active templates
                      .reduce((acc, todo) => {
                        if (!acc[todo.department]) {
                          acc[todo.department] = [];
                        }
                        acc[todo.department].push(todo);
                        return acc;
                      }, {} as Record<string, typeof todos>)
                  )
                  .sort(([a], [b]) => a.localeCompare(b)) // Sort departments alphabetically
                  .map(([department, departmentTodos]) => (
                    <div key={department} className="space-y-3">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {department}
                        </h3>
                        <Badge variant="secondary">
                          {departmentTodos.length} template{departmentTodos.length !== 1 ? 's' : ''}
                        </Badge>
                      </div>
                      <div className="grid gap-3">
                        {departmentTodos
                          .sort((a, b) => a.name.localeCompare(b.name))
                          .map((todo) => (
                            <div 
                              key={todo.id} 
                              className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-700/50 hover-elevate"
                              data-testid={`template-item-${todo.id}`}
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex-1 space-y-1">
                                  <h4 className="font-medium text-gray-900 dark:text-white">
                                    {todo.name}
                                  </h4>
                                  {todo.description && (
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                      {todo.description}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-3 text-xs text-gray-500">
                                    {todo.estimatedHours && (
                                      <span>
                                        ⏰ {todo.estimatedHours} hours estimated
                                      </span>
                                    )}
                                    <span>
                                      🏷️ Template
                                    </span>
                                  </div>
                                </div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditFromOverview(todo)}
                                  data-testid={`button-edit-template-${todo.id}`}
                                  className="ml-4 gap-1"
                                >
                                  <Edit className="w-3 h-3" />
                                  Edit
                                </Button>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <ClipboardList className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    No Todo Templates Found
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    Create your first todo template in the Todo Templates tab
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        </Tabs>

      </div>
    </div>
  );
}