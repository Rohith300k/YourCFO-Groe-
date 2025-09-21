import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Plus, Edit, Phone, Building, MessageSquare, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Employee, InsertEmployee } from "@shared/schema";

export default function Employees() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isBulkMessageModalOpen, setIsBulkMessageModalOpen] = useState(false);
  const { toast } = useToast();

  const { data: employees, isLoading } = useQuery<Employee[]>({
    queryKey: ['api', 'employees'],
  });

  const createEmployeeMutation = useMutation({
    mutationFn: (data: InsertEmployee) => apiRequest("POST", "/api/employees", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api', 'employees'] });
      setIsAddModalOpen(false);
      toast({
        title: "Employee Added",
        description: "New employee has been added successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add employee. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateEmployeeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertEmployee> }) =>
      apiRequest("PUT", `/api/employees/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api', 'employees'] });
      setEditingEmployee(null);
      toast({
        title: "Employee Updated",
        description: "Employee information has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update employee. Please try again.",
        variant: "destructive",
      });
    },
  });

  const sendBulkMessageMutation = useMutation({
    mutationFn: (message: string) => apiRequest("POST", "/api/send-bulk-message", { message }),
    onSuccess: () => {
      setIsBulkMessageModalOpen(false);
      toast({
        title: "Messages Sent",
        description: "WhatsApp messages have been sent to all active employees.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send bulk message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const employeeData = {
      name: formData.get("name") as string,
      phoneNumber: formData.get("phoneNumber") as string,
      department: formData.get("department") as string,
      isActive: formData.get("isActive") === "true",
    };

    if (editingEmployee) {
      updateEmployeeMutation.mutate({ id: editingEmployee.id, data: employeeData });
    } else {
      createEmployeeMutation.mutate(employeeData);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex bg-app-background">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <Header
            title="Employees"
            description="Manage your team members and their information"
          />
          <main className="flex-1 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6">
                    <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-muted rounded w-1/2 mb-4"></div>
                    <div className="h-8 bg-muted rounded w-16"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-app-background" data-testid="employees-page">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <Header
          title="Employees"
          description="Manage your team members and their information"
          showBackButton={true}
        />
        
        <main className="flex-1 p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-semibold text-foreground">All Employees</h2>
              <p className="text-sm text-muted-foreground">
                {employees?.length || 0} team members
              </p>
            </div>
            <div className="flex space-x-3">
              <Button 
                onClick={() => setIsBulkMessageModalOpen(true)}
                variant="outline"
                disabled={!employees?.some(e => e.isActive)}
                data-testid="button-bulk-message"
              >
                <MessageSquare className="mr-2 h-4 w-4" />
                Message All
              </Button>
              <Button 
                onClick={() => setIsAddModalOpen(true)}
                data-testid="button-add-employee"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Employee
              </Button>
            </div>
          </div>

          {!employees || employees.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <p className="text-muted-foreground">No employees found. Add your first team member to get started.</p>
                <Button 
                  onClick={() => setIsAddModalOpen(true)} 
                  className="mt-4"
                  data-testid="button-add-first-employee"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Employee
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {employees.map((employee) => (
                <Card key={employee.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback>
                            {employee.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-semibold text-foreground">{employee.name}</h3>
                          <p className="text-sm text-muted-foreground">{employee.department}</p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingEmployee(employee)}
                        data-testid={`button-edit-${employee.id}`}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                    </div>
                    
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center space-x-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">{employee.phoneNumber}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Building className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">{employee.department}</span>
                      </div>
                    </div>
                    
                    <div className="mt-4">
                      <Badge 
                        variant={employee.isActive ? "default" : "secondary"}
                        className={employee.isActive ? "bg-success text-white" : ""}
                      >
                        {employee.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Add/Edit Employee Modal */}
      <Dialog 
        open={isAddModalOpen || !!editingEmployee} 
        onOpenChange={(open) => {
          if (!open) {
            setIsAddModalOpen(false);
            setEditingEmployee(null);
          }
        }}
      >
        <DialogContent data-testid="employee-modal">
          <DialogHeader>
            <DialogTitle>
              {editingEmployee ? "Edit Employee" : "Add New Employee"}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                name="name"
                required
                defaultValue={editingEmployee?.name || ""}
                data-testid="input-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phoneNumber">Phone Number (with country code)</Label>
              <Input
                id="phoneNumber"
                name="phoneNumber"
                type="tel"
                required
                placeholder="+1234567890"
                defaultValue={editingEmployee?.phoneNumber || ""}
                data-testid="input-phone"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                name="department"
                required
                defaultValue={editingEmployee?.department || ""}
                data-testid="input-department"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="isActive">Status</Label>
              <Select name="isActive" defaultValue={editingEmployee?.isActive ? "true" : "false"}>
                <SelectTrigger data-testid="select-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Active</SelectItem>
                  <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingEmployee(null);
                }}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={createEmployeeMutation.isPending || updateEmployeeMutation.isPending}
                data-testid="button-save"
              >
                {createEmployeeMutation.isPending || updateEmployeeMutation.isPending
                  ? "Saving..."
                  : editingEmployee
                  ? "Update Employee"
                  : "Add Employee"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Message Modal */}
      <Dialog open={isBulkMessageModalOpen} onOpenChange={setIsBulkMessageModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Message to All Active Employees</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            const message = formData.get("message") as string;
            if (message.trim()) {
              sendBulkMessageMutation.mutate(message);
            }
          }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                name="message"
                required
                placeholder="Hi team! Please share your daily tasks for today..."
                rows={4}
                data-testid="textarea-bulk-message"
              />
            </div>
            
            <div className="text-sm text-muted-foreground">
              This will send a WhatsApp message to {employees?.filter(e => e.isActive).length || 0} active employees.
            </div>

            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsBulkMessageModalOpen(false)}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={sendBulkMessageMutation.isPending}
                data-testid="button-send-bulk"
              >
                <Send className="mr-2 h-4 w-4" />
                {sendBulkMessageMutation.isPending ? "Sending..." : "Send Messages"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
