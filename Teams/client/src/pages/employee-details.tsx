import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { queryKeys, invalidationHelpers } from "@/lib/queryKeys";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, CheckSquare, MessageSquare, TrendingUp, Trash2 } from "lucide-react";
import { format } from "date-fns";
import type { Employee, TaskWithTodo, TimeEntry } from "@shared/schema";
import { getTaskDisplayName, getTaskEstimatedHours } from "@shared/utils/displayHelpers";

export default function EmployeeDetails() {
  const { employeeId } = useParams();
  const { toast } = useToast();

  const { data: employee } = useQuery<Employee>({
    queryKey: employeeId ? queryKeys.api.employees.byId(employeeId) : [],
    queryFn: () => fetch(`/api/employees/${employeeId}`).then(res => res.json()),
  });

  const { data: tasks } = useQuery<TaskWithTodo[]>({
    queryKey: employeeId ? queryKeys.api.tasks.employee(employeeId) : [],
    queryFn: () => fetch(`/api/tasks?employeeId=${employeeId}`).then(res => res.json()),
  });

  const { data: timeEntries } = useQuery<TimeEntry[]>({
    queryKey: employeeId ? queryKeys.api.timeEntries.employee(employeeId) : [],
    queryFn: () => fetch(`/api/time-entries?employeeId=${employeeId}`).then(res => res.json()),
  });

  // Bot conversations feature not implemented yet
  // const { data: conversations } = useQuery({
  //   queryKey: ["/api/bot-conversations", employeeId],
  //   queryFn: () => fetch(`/api/bot-conversations?employeeId=${employeeId}`).then(res => res.json()),
  // });

  if (!employee) {
    return (
      <div className="min-h-screen flex bg-app-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground">Loading employee details...</p>
          </div>
        </div>
      </div>
    );
  }

  // Calculate metrics
  const totalHours = timeEntries?.reduce((sum, entry) => sum + entry.hours, 0) || 0;
  const completedTasks = tasks?.filter(task => task.status === 'completed').length || 0;
  const totalTasks = tasks?.length || 0;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  // Bot conversations not implemented yet
  const recentConversations: any[] = [];

  // Delete time entry mutation
  const deleteTimeMutation = useMutation({
    mutationFn: async (entryId: string) => {
      const response = await apiRequest('DELETE', `/api/time-entries/${entryId}`);
      return response;
    },
    onSuccess: () => {
      toast({ 
        title: "Deleted! 🗑️", 
        description: "Time entry removed successfully!" 
      });
      // CRITICAL: Cascade invalidation for time entry changes
      invalidationHelpers.invalidateAfterTimeEntryChange(queryClient);
    },
    onError: () => {
      toast({ 
        title: "Error", 
        description: "Failed to delete time entry",
        variant: "destructive"
      });
    }
  });

  const handleDeleteTimeEntry = (entryId: string) => {
    if (confirm("Are you sure you want to delete this time entry?")) {
      deleteTimeMutation.mutate(entryId);
    }
  };

  return (
    <div className="min-h-screen flex bg-app-background" data-testid="employee-details-page">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <Header
          title={`${employee.name} - Activity Report`}
          description={`Detailed breakdown of tasks, time, and bot interactions for ${employee.name}`}
        />
        
        <main className="flex-1 p-6">
          {/* Back Button */}
          <div className="mb-6">
            <Link href="/reports">
              <Button variant="outline" data-testid="button-back-to-reports">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Reports
              </Button>
            </Link>
          </div>

          {/* Employee Header */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold" data-testid="employee-name">{employee.name}</h2>
                  <p className="text-muted-foreground">{employee.department}</p>
                  <p className="text-sm text-muted-foreground">{employee.phoneNumber}</p>
                </div>
                <div className="text-right">
                  <Badge 
                    variant={employee.isActive ? "default" : "secondary"}
                    className={employee.isActive ? "bg-success text-white" : ""}
                    data-testid="employee-status"
                  >
                    {employee.isActive ? "Active" : "Inactive"}
                  </Badge>
                  {employee.telegramChatId && (
                    <p className="text-xs text-success mt-2">🤖 Connected to Bot</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="total-hours">
                  {totalHours}h
                </div>
                <p className="text-xs text-muted-foreground">
                  Logged via bot
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Tasks</CardTitle>
                <CheckSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="task-count">
                  {completedTasks}/{totalTasks}
                </div>
                <p className="text-xs text-muted-foreground">
                  Completed/Total
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="completion-rate">
                  {completionRate}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Task completion
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Bot Messages</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="message-count">
                  {recentConversations.length}
                </div>
                <p className="text-xs text-muted-foreground">
                  Total interactions
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Tasks */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Tasks</CardTitle>
              </CardHeader>
              <CardContent>
                {tasks && tasks.length > 0 ? (
                  <div className="space-y-3">
                    {tasks.slice(0, 10).map((task) => (
                      <div key={task.id} className="flex items-center justify-between p-3 border rounded">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm" data-testid={`task-title-${task.id}`}>
                            {getTaskDisplayName(task)}
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            {task.createdAt && format(new Date(task.createdAt), 'MMM dd, yyyy')}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          {getTaskEstimatedHours(task) > 0 && (
                            <span className="text-xs text-muted-foreground">
                              {getTaskEstimatedHours(task)}h est.
                            </span>
                          )}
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
                    <p className="text-muted-foreground">No tasks recorded yet</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Tasks will appear when {employee.name} messages the bot
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Time Entries */}
            <Card>
              <CardHeader>
                <CardTitle>Time Entries</CardTitle>
              </CardHeader>
              <CardContent>
                {timeEntries && timeEntries.length > 0 ? (
                  <div className="space-y-3">
                    {timeEntries.slice(0, 10).map((entry) => (
                      <div key={entry.id} className="flex items-center justify-between p-3 border rounded">
                        <div className="flex-1">
                          <p className="text-sm" data-testid={`time-entry-desc-${entry.id}`}>
                            {entry.description?.substring(0, 50)}
                            {entry.description && entry.description.length > 50 ? '...' : ''}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {entry.date && format(new Date(entry.date), 'MMM dd, yyyy')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="font-medium text-sm" data-testid={`time-entry-hours-${entry.id}`}>
                            {entry.hours}h
                          </div>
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
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No time entries yet</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Hours will be logged when {employee.name} reports time via bot
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Bot Conversation History */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Recent Bot Conversations</CardTitle>
            </CardHeader>
            <CardContent>
              {recentConversations.length > 0 ? (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {recentConversations.map((conversation) => (
                    <div key={conversation.id} className={`p-3 rounded ${
                      conversation.messageType === 'incoming' 
                        ? 'bg-blue-50 dark:bg-blue-900/20' 
                        : 'bg-gray-50 dark:bg-gray-900/20'
                    }`}>
                      <div className="flex items-center justify-between mb-1">
                        <Badge variant={conversation.messageType === 'incoming' ? 'default' : 'secondary'}>
                          {conversation.messageType === 'incoming' ? '👤 Employee' : '🤖 Bot'}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {conversation.timestamp && format(new Date(conversation.timestamp), 'MMM dd, HH:mm')}
                        </span>
                      </div>
                      <p className="text-sm" data-testid={`conversation-${conversation.id}`}>
                        {conversation.message}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No bot conversations yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Messages will appear when {employee.name} interacts with the bot
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}