import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Eye, EyeOff, Filter, Search, Building2, ListTodo } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { queryKeys, invalidationHelpers } from "@/lib/queryKeys";
import { useAuth } from "@/lib/auth";
import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import type { Todo, Department } from "@shared/schema";
import { insertTodoSchema } from "@shared/schema";

export default function TodosTable() {
  const { hasAdminAccess } = useAuth();
  const { toast } = useToast();
  
  // State for filtering and searching
  const [departmentFilter, setDepartmentFilter] = useState<string>("All Departments");
  const [searchTerm, setSearchTerm] = useState("");
  
  // State for adding/editing todos
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [formValues, setFormValues] = useState({
    name: "",
    group: "",
    subgroup: "",
    description: "",
    estimatedHours: ""
  });

  // Fetch all todos
  const { data: todos, isLoading: todosLoading } = useQuery<Todo[]>({
    queryKey: queryKeys.api.admin.todos.all,
    enabled: hasAdminAccess
  });

  // Get unique departments from existing todos for filtering
  const activeDepartments = todos ? 
    Array.from(new Set(todos.map(todo => todo.department).filter(Boolean))).sort()
    : [];

  // Department filter options
  const filterDepartments = ["All Departments", ...activeDepartments];

  // Create todo mutation
  const createTodoMutation = useMutation({
    mutationFn: async (todoData: typeof formValues) => {
      const response = await apiRequest('POST', '/api/admin/todos', {
        name: todoData.name,
        group: todoData.group,
        subgroup: todoData.subgroup || undefined,
        description: todoData.description || undefined,
        estimatedHours: todoData.estimatedHours ? parseInt(todoData.estimatedHours) : undefined,
        active: true
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Todo Created",
        description: "New todo has been successfully created."
      });
      invalidationHelpers.invalidateAfterTodoChange(queryClient);
      setIsAddDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to create todo. Please try again.",
        variant: "destructive"
      });
      console.error('Create todo error:', error);
    }
  });

  // Update todo mutation
  const updateTodoMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: typeof formValues }) => {
      const response = await apiRequest('PATCH', `/api/admin/todos/${id}`, {
        name: data.name,
        group: data.group,
        subgroup: data.subgroup || undefined,
        description: data.description || undefined,
        estimatedHours: data.estimatedHours ? parseInt(data.estimatedHours) : undefined,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Todo Updated",
        description: "Todo has been successfully updated."
      });
      invalidationHelpers.invalidateAfterTodoChange(queryClient);
      setEditingTodo(null);
      resetForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to update todo. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Hide todo mutation
  const hideTodoMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest('POST', `/api/todos/${id}/hide`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Todo Hidden",
        description: "Todo has been hidden from your view."
      });
      invalidationHelpers.invalidateAfterTodoChange(queryClient);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to hide todo. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Unhide todo mutation
  const unhideTodoMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest('POST', `/api/todos/${id}/unhide`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Todo Unhidden",
        description: "Todo is now visible in your view."
      });
      invalidationHelpers.invalidateAfterTodoChange(queryClient);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to unhide todo. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Filter todos based on department and search term
  const filteredTodos = todos?.filter(todo => {
    const matchesDepartment = departmentFilter === "All Departments" || todo.department === departmentFilter;
    const matchesSearch = todo.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (todo.description?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
                         (todo.subgroup?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
                         (todo.group?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
                         (todo.department?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    return matchesDepartment && matchesSearch;
  }) || [];

  const resetForm = () => {
    setFormValues({
      name: "",
      group: "",
      subgroup: "",
      description: "",
      estimatedHours: ""
    });
  };

  const handleAdd = () => {
    resetForm();
    setIsAddDialogOpen(true);
  };

  const handleEdit = (todo: Todo) => {
    setFormValues({
      name: todo.name,
      group: todo.group,
      subgroup: todo.subgroup || "",
      description: todo.description || "",
      estimatedHours: todo.estimatedHours?.toString() || ""
    });
    setEditingTodo(todo);
  };

  const handleSubmit = () => {
    if (!formValues.name.trim() || !formValues.group.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in the required fields (Title and Group).",
        variant: "destructive"
      });
      return;
    }

    if (editingTodo) {
      updateTodoMutation.mutate({ id: editingTodo.id, data: formValues });
    } else {
      createTodoMutation.mutate(formValues);
    }
  };

  const handleHideToggle = async (todo: Todo) => {
    try {
      // Check if todo is currently hidden
      const response = await apiRequest('GET', `/api/todos/${todo.id}/hidden-status`);
      const { isHidden } = await response.json();
      
      if (isHidden) {
        // Todo is hidden, so unhide it
        unhideTodoMutation.mutate(todo.id);
      } else {
        // Todo is visible, so hide it
        hideTodoMutation.mutate(todo.id);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to check todo status. Please try again.",
        variant: "destructive"
      });
    }
  };

  if (!hasAdminAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-6">
          <CardContent className="text-center">
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">You need admin access to view the todos table.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex flex-col flex-1">
        <Header 
          title="Todos Management"
          description="Manage department todos and tasks"
        />
        
        <main className="flex-1 overflow-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-2">
                <ListTodo className="h-6 w-6" />
                <h1 className="text-2xl font-bold" data-testid="text-page-title">Todos Management</h1>
              </div>
              <Button 
                onClick={handleAdd} 
                className="flex items-center gap-2"
                data-testid="button-add-todo"
              >
                <Plus className="h-4 w-4" />
                Add Todo
              </Button>
            </div>

            {/* Filters */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <Label htmlFor="search">Search</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="search"
                        placeholder="Search todos by title, description, department, or subgroup..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                        data-testid="input-search"
                      />
                    </div>
                  </div>
                  <div className="sm:w-64">
                    <Label htmlFor="department-filter">Department</Label>
                    <Select 
                      value={departmentFilter} 
                      onValueChange={setDepartmentFilter}
                    >
                      <SelectTrigger id="department-filter" data-testid="select-department-filter">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {filterDepartments.map(department => (
                          <SelectItem key={department} value={department}>
                            {department}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Todos Table */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Todos ({filteredTodos.length})</span>
                  {departmentFilter !== "All Departments" && (
                    <Badge variant="secondary">
                      <Building2 className="h-3 w-3 mr-1" />
                      {departmentFilter}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {todosLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <div className="text-center">
                      <div className="text-muted-foreground">Loading todos...</div>
                    </div>
                  </div>
                ) : filteredTodos.length === 0 ? (
                  <div className="text-center p-8 text-muted-foreground">
                    <ListTodo className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-medium mb-2">No todos found</h3>
                    <p>
                      {searchTerm || departmentFilter !== "All Departments" 
                        ? "No todos match your current filters." 
                        : "Get started by adding your first todo."
                      }
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Department</TableHead>
                          <TableHead>Group</TableHead>
                          <TableHead>Subgroup</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead className="text-right">Est. Hours</TableHead>
                          <TableHead className="w-24">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredTodos.map((todo: Todo) => (
                          <TableRow key={todo.id} data-testid={`row-todo-${todo.id}`}>
                            <TableCell>
                              <Badge variant="outline" className="font-medium">
                                {todo.department}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="font-medium">
                                {todo.group}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {todo.subgroup ? (
                                <Badge variant="secondary" className="text-xs">
                                  {todo.subgroup}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </TableCell>
                            <TableCell className="font-medium" data-testid={`text-todo-title-${todo.id}`}>
                              {todo.name}
                            </TableCell>
                            <TableCell className="max-w-xs">
                              <div className="truncate" title={todo.description || undefined}>
                                {todo.description || <span className="text-muted-foreground">-</span>}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              {todo.estimatedHours ? (
                                <span className="font-mono">{todo.estimatedHours}h</span>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => handleEdit(todo)}
                                  data-testid={`button-edit-todo-${todo.id}`}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => handleHideToggle(todo)}
                                  disabled={hideTodoMutation.isPending || unhideTodoMutation.isPending}
                                  data-testid={`button-hide-toggle-todo-${todo.id}`}
                                  title="Hide/Unhide todo from your view"
                                >
                                  <EyeOff className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={isAddDialogOpen || !!editingTodo} onOpenChange={(open) => {
        if (!open) {
          setIsAddDialogOpen(false);
          setEditingTodo(null);
          resetForm();
        }
      }}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-todo-form">
          <DialogHeader>
            <DialogTitle>
              {editingTodo ? "Edit Todo" : "Add New Todo"}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="todo-name">Title *</Label>
              <Input
                id="todo-name"
                value={formValues.name}
                onChange={(e) => setFormValues(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter todo title"
                data-testid="input-todo-title"
              />
            </div>

            <div>
              <Label htmlFor="todo-group">Group *</Label>
              <Input
                id="todo-group"
                value={formValues.group}
                onChange={(e) => setFormValues(prev => ({ ...prev, group: e.target.value }))}
                placeholder="Enter group name (e.g., Design, Marketing, Engineering)"
                data-testid="input-todo-group"
              />
            </div>

            <div>
              <Label htmlFor="todo-subgroup">Subgroup</Label>
              <Input
                id="todo-subgroup"
                value={formValues.subgroup}
                onChange={(e) => setFormValues(prev => ({ ...prev, subgroup: e.target.value }))}
                placeholder="Enter subgroup (optional)"
                data-testid="input-todo-subgroup"
              />
            </div>

            <div>
              <Label htmlFor="todo-description">Description</Label>
              <Input
                id="todo-description"
                value={formValues.description}
                onChange={(e) => setFormValues(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter description (optional)"
                data-testid="input-todo-description"
              />
            </div>

            <div>
              <Label htmlFor="todo-hours">Estimated Hours</Label>
              <Input
                id="todo-hours"
                type="number"
                min="0"
                step="0.5"
                value={formValues.estimatedHours}
                onChange={(e) => setFormValues(prev => ({ ...prev, estimatedHours: e.target.value }))}
                placeholder="Enter estimated hours"
                data-testid="input-todo-hours"
              />
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setIsAddDialogOpen(false);
                setEditingTodo(null);
                resetForm();
              }}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={createTodoMutation.isPending || updateTodoMutation.isPending}
              data-testid="button-submit"
            >
              {createTodoMutation.isPending || updateTodoMutation.isPending 
                ? "Saving..." 
                : editingTodo ? "Update Todo" : "Add Todo"
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}