import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Plus, Edit, Clock, Calendar, Download, Upload } from "lucide-react";
import { AnimatedLoader, SkeletonLoader } from "@/components/ui/animated-loader";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { queryKeys, invalidationHelpers } from "@/lib/queryKeys";
import type { TaskWithTodo, Employee, InsertTask } from "@shared/schema";
import { getTaskDisplayName, getTaskDisplayDescription, getTaskEstimatedHours } from "@shared/utils/displayHelpers";

export default function Tasks() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskWithTodo | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<string>("all");
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const { toast } = useToast();

  const { data: tasks, isLoading: tasksLoading } = useQuery<TaskWithTodo[]>({
    queryKey: selectedEmployee !== "all" 
      ? queryKeys.api.tasks.employee(selectedEmployee)
      : queryKeys.api.tasks.all,
  });

  const { data: employees } = useQuery<Employee[]>({
    queryKey: queryKeys.api.employees.all,
  });

  const createTaskMutation = useMutation({
    mutationFn: (data: InsertTask) => apiRequest("POST", "/api/tasks", data),
    onSuccess: () => {
      // CRITICAL: Cascade invalidation for task changes
      invalidationHelpers.invalidateAfterTaskChange(queryClient);
      setIsAddModalOpen(false);
      toast({
        title: "Task Created",
        description: "New task has been created successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create task. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertTask> }) =>
      apiRequest("PUT", `/api/tasks/${id}`, data),
    onSuccess: () => {
      // CRITICAL: Cascade invalidation for task changes
      invalidationHelpers.invalidateAfterTaskChange(queryClient);
      setEditingTask(null);
      toast({
        title: "Task Updated",
        description: "Task has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update task. Please try again.",
        variant: "destructive",
      });
    },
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

    // Get current employee ID (for employee mode, use first employee as default)
    const currentEmployeeId = employees?.[0]?.id;
    if (!currentEmployeeId) {
      toast({
        title: "Error", 
        description: "No employee found. Please add employees first.",
        variant: "destructive",
      });
      return;
    }

    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = e.target?.result as ArrayBuffer;
        const base64 = btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(data))));
        bulkUploadMutation.mutate({ excelData: base64, employeeId: currentEmployeeId });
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

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const taskData = {
      employeeId: formData.get("employeeId") as string,
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      status: formData.get("status") as "pending" | "in_progress" | "completed",
      estimatedHours: parseInt(formData.get("estimatedHours") as string) || undefined,
      actualHours: parseInt(formData.get("actualHours") as string) || undefined,
    };

    if (editingTask) {
      updateTaskMutation.mutate({ id: editingTask.id, data: taskData });
    } else {
      createTaskMutation.mutate(taskData);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      completed: { className: "bg-success text-white", label: "Completed" },
      in_progress: { className: "bg-primary text-white", label: "In Progress" },
      pending: { className: "bg-warning text-white", label: "Pending" },
    };
    
    const config = variants[status as keyof typeof variants] || variants.pending;
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  const getEmployeeName = (employeeId: string) => {
    const employee = employees?.find(emp => emp.id === employeeId);
    return employee?.name || "Unknown Employee";
  };

  if (tasksLoading) {
    return (
      <div className="min-h-screen flex bg-app-background">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <Header title="Tasks" description="Manage and track all team tasks" />
          <main className="flex-1 p-6">
            <div className="text-center mb-8">
              <AnimatedLoader 
                type="wave" 
                size="lg" 
                text="Loading your tasks..." 
              />
            </div>
            <SkeletonLoader type="card" count={5} className="space-y-4" />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-app-background" data-testid="tasks-page">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <Header
          title="Tasks" 
          description="Manage and track all team tasks"
          showBackButton={true}
        />
        
        <main className="flex-1 p-6">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center space-x-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">All Tasks</h2>
                <p className="text-sm text-muted-foreground">
                  {tasks?.length || 0} tasks
                </p>
              </div>
              
              <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                <SelectTrigger className="w-48" data-testid="select-employee-filter">
                  <SelectValue placeholder="Filter by employee" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Employees</SelectItem>
                  {employees?.map(employee => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex space-x-2">
              <Button 
                variant="outline"
                onClick={handleDownloadTemplate}
                data-testid="button-download-template"
              >
                <Download className="h-4 w-4 mr-2" />
                Download Template
              </Button>
              
              <Button 
                variant="outline"
                onClick={() => setIsUploadModalOpen(true)}
                data-testid="button-bulk-upload"
              >
                <Upload className="h-4 w-4 mr-2" />
                Bulk Upload
              </Button>
              
              <Button 
                onClick={() => setIsAddModalOpen(true)}
                data-testid="button-add-task"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </Button>
            </div>
          </div>

          {!tasks || tasks.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <p className="text-muted-foreground">No tasks found. Create your first task to get started.</p>
                <Button 
                  onClick={() => setIsAddModalOpen(true)} 
                  className="mt-4"
                  data-testid="button-add-first-task"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Task
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {tasks.map((task) => (
                <Card key={task.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="font-semibold text-foreground">{getTaskDisplayName(task)}</h3>
                          {getStatusBadge(task.status)}
                        </div>
                        
                        {getTaskDisplayDescription(task) && (
                          <p className="text-sm text-muted-foreground mb-3">{getTaskDisplayDescription(task)}</p>
                        )}
                        
                        <div className="flex items-center space-x-6">
                          <div className="flex items-center space-x-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-xs">
                                {getEmployeeName(task.employeeId).split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-muted-foreground">
                              {getEmployeeName(task.employeeId)}
                            </span>
                          </div>
                          
                          {getTaskEstimatedHours(task) > 0 && (
                            <div className="flex items-center space-x-1">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm text-muted-foreground">
                                {task.actualHours || getTaskEstimatedHours(task)}h
                                {task.actualHours && getTaskEstimatedHours(task) && 
                                  ` / ${getTaskEstimatedHours(task)}h estimated`
                                }
                              </span>
                            </div>
                          )}
                          
                          {task.createdAt && (
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm text-muted-foreground">
                                {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingTask(task)}
                        data-testid={`button-edit-task-${task.id}`}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Add/Edit Task Modal */}
      <Dialog 
        open={isAddModalOpen || !!editingTask} 
        onOpenChange={(open) => {
          if (!open) {
            setIsAddModalOpen(false);
            setEditingTask(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-[500px]" data-testid="task-modal">
          <DialogHeader>
            <DialogTitle>
              {editingTask ? "Edit Task" : "Create New Task"}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="employeeId">Assign to Employee</Label>
              <Select name="employeeId" defaultValue={editingTask?.employeeId || ""} required>
                <SelectTrigger data-testid="select-employee">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees?.map(employee => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Task Title</Label>
              <Input
                id="title"
                name="title"
                required
                defaultValue={editingTask ? getTaskDisplayName(editingTask) : ""}
                data-testid="input-title"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                defaultValue={editingTask ? getTaskDisplayDescription(editingTask) : ""}
                data-testid="textarea-description"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select name="status" defaultValue={editingTask?.status || "pending"}>
                  <SelectTrigger data-testid="select-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="estimatedHours">Estimated Hours</Label>
                <Input
                  id="estimatedHours"
                  name="estimatedHours"
                  type="number"
                  min="0"
                  step="0.5"
                  defaultValue={editingTask ? getTaskEstimatedHours(editingTask)?.toString() || "" : ""}
                  data-testid="input-estimated-hours"
                />
              </div>
            </div>

            {editingTask && (
              <div className="space-y-2">
                <Label htmlFor="actualHours">Actual Hours</Label>
                <Input
                  id="actualHours"
                  name="actualHours"
                  type="number"
                  min="0"
                  step="0.5"
                  defaultValue={editingTask?.actualHours || ""}
                  data-testid="input-actual-hours"
                />
              </div>
            )}

            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingTask(null);
                }}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={createTaskMutation.isPending || updateTaskMutation.isPending}
                data-testid="button-save"
              >
                {createTaskMutation.isPending || updateTaskMutation.isPending ? (
                  <div className="flex items-center space-x-2">
                    <AnimatedLoader type="spinner" size="sm" />
                    <span>Saving...</span>
                  </div>
                ) : editingTask
                ? "Update Task"
                : "Create Task"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Upload Modal */}
      <Dialog open={isUploadModalOpen} onOpenChange={setIsUploadModalOpen}>
        <DialogContent className="sm:max-w-[500px]" data-testid="bulk-upload-modal">
          <DialogHeader>
            <DialogTitle>Bulk Upload Tasks</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground space-y-2">
              <p>Follow these steps to bulk upload tasks:</p>
              <ol className="list-decimal list-inside space-y-1 ml-4">
                <li>Download the Excel template using the "Download Template" button</li>
                <li>Fill in your tasks with proper details</li>
                <li>Upload the completed Excel file below</li>
              </ol>
            </div>
            
            <div className="border-2 border-dashed border-muted rounded-lg p-6 text-center">
              <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <div className="mb-2">
                <label htmlFor="bulk-upload-input" className="cursor-pointer">
                  <span className="text-sm font-medium text-foreground hover:text-primary">
                    Click to upload Excel file
                  </span>
                  <input
                    id="bulk-upload-input"
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileUpload}
                    className="hidden"
                    data-testid="input-bulk-upload-file"
                  />
                </label>
              </div>
              <p className="text-xs text-muted-foreground">
                Supports .xlsx and .xls files
              </p>
            </div>
            
            {bulkUploadMutation.isPending && (
              <div className="text-center py-4">
                <AnimatedLoader 
                  type="dots" 
                  size="md" 
                  text="Processing your tasks..." 
                />
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsUploadModalOpen(false)}
              disabled={bulkUploadMutation.isPending}
              data-testid="button-cancel-upload"
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
