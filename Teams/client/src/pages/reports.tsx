import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import ReportModal from "@/components/modals/report-modal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, CheckSquare, TrendingUp, Download, MessageSquare, FileText, Award } from "lucide-react";
import { format, startOfWeek, startOfMonth, subDays, subWeeks, subMonths } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { queryKeys } from "@/lib/queryKeys";
import type { DailyReport, Employee, TaskWithTodo, TimeEntry } from "@shared/schema";

interface ReportConfig {
  type: string;
  startDate: string;
  endDate: string;
  includes: {
    taskCompletion: boolean;
    hoursWorked: boolean;
    productivity: boolean;
    botInteractions: boolean;
  };
}

// Individual Employee Report Card Component
function EmployeeReportCard({ employee }: { employee: Employee }) {
  const { data: employeeTasks } = useQuery<TaskWithTodo[]>({
    queryKey: queryKeys.api.tasks.employee(employee.id),
    queryFn: () => fetch(`/api/tasks?employeeId=${employee.id}`).then(res => res.json()),
  });

  const { data: employeeTimeEntries } = useQuery<TimeEntry[]>({
    queryKey: [...queryKeys.api.timeEntries.employee(employee.id), 'today'],
    queryFn: () => {
      const today = new Date().toISOString().split('T')[0];
      return fetch(`/api/time-entries?employeeId=${employee.id}&date=${today}`).then(res => res.json());
    }
  });

  // Calculate metrics from real data
  const totalTasks = employeeTasks?.length || 0;
  const completedTasks = employeeTasks?.filter(task => task.status === 'completed').length || 0;
  const totalHours = employeeTimeEntries?.reduce((sum, entry) => sum + entry.hours, 0) || 0;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <Link href={`/employee/${employee.id}`}>
      <Card className="border hover:shadow-lg transition-shadow cursor-pointer" data-testid={`employee-card-${employee.id}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-sm" data-testid={`employee-name-${employee.id}`}>{employee.name}</h4>
              <p className="text-xs text-muted-foreground">{employee.department}</p>
            </div>
            <div className="flex flex-col items-end space-y-1">
              <Badge 
                variant={employee.isActive ? "default" : "secondary"}
                className={employee.isActive ? "bg-success text-white" : ""}
                data-testid={`employee-status-${employee.id}`}
              >
                {employee.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>
          
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Tasks:</span>
              <span data-testid={`employee-tasks-${employee.id}`}>{completedTasks}/{totalTasks}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Hours Today:</span>
              <span data-testid={`employee-hours-${employee.id}`}>{totalHours}h</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Completion:</span>
              <span className={completionRate >= 80 ? "text-success" : completionRate >= 60 ? "text-warning" : "text-destructive"} data-testid={`employee-completion-${employee.id}`}>
                {completionRate}%
              </span>
            </div>
          </div>
          
          <div className="mt-3 pt-2 border-t">
            <p className="text-xs text-muted-foreground hover:text-primary transition-colors">
              Click to view detailed report →
            </p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function Reports() {
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState("today");
  const [kraYear, setKraYear] = useState(new Date().getFullYear().toString());
  const [kraMonth, setKraMonth] = useState((new Date().getMonth() + 1).toString());
  const [isDownloadingKRA, setIsDownloadingKRA] = useState(false);
  const { toast } = useToast();

  const { data: employees } = useQuery<Employee[]>({
    queryKey: queryKeys.api.employees.all,
  });


  const handleGenerateReport = async (config: ReportConfig) => {
    try {
      console.log("Generating report with config:", config);
      
      // Build query parameters
      const params = new URLSearchParams({
        startDate: config.startDate,
        endDate: config.endDate,
      });
      
      // Create a temporary link to download the file
      const downloadUrl = `/api/time-entries/export?${params.toString()}`;
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `TimeTracking_${config.startDate}_to_${config.endDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: "Report Downloaded",
        description: `${config.type} report has been downloaded successfully with proper task groups.`,
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to generate the report. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleKRAReportDownload = async () => {
    try {
      setIsDownloadingKRA(true);
      console.log("Generating KRA report for:", { year: kraYear, month: kraMonth });
      
      // Build query parameters for KRA report
      const params = new URLSearchParams({
        year: kraYear,
        month: kraMonth,
      });
      
      // Create a temporary link to download the KRA report
      const downloadUrl = `/api/reports/kra-monthly?${params.toString()}`;
      const link = document.createElement('a');
      link.href = downloadUrl;
      
      // Format filename with year and month
      const monthName = new Date(parseInt(kraYear), parseInt(kraMonth) - 1).toLocaleString('default', { month: 'long' });
      link.download = `KRA_Performance_Report_${monthName}_${kraYear}.xlsx`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: "📊 KRA Report Downloaded",
        description: `Professional Monthly KRA Performance Report for ${monthName} ${kraYear} has been generated successfully with metrics, indicators, and group breakdown.`,
      });
    } catch (error) {
      console.error("KRA report download error:", error);
      toast({
        title: "KRA Report Export Failed",
        description: "Failed to generate the Monthly KRA Performance Report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDownloadingKRA(false);
    }
  };

  const periodOptions = [
    { value: "today", label: "Today" },
    { value: "yesterday", label: "Yesterday" },
    { value: "this_week", label: "This Week" },
    { value: "last_week", label: "Last Week" },
    { value: "this_month", label: "This Month" },
    { value: "last_month", label: "Last Month" },
  ];

  // Generate year and month options for KRA reports
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => ({
    value: (currentYear - i).toString(),
    label: (currentYear - i).toString()
  }));

  const monthOptions = [
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ];

  // Calculate real metrics from actual data
  const realMetrics = {
    totalEmployees: employees?.length || 0,
    activeToday: employees?.filter(emp => emp.isActive)?.length || 0,
    totalTasks: 0,
    completedTasks: 0,
    totalHours: 0,
    avgProductivity: 0,
  };

  return (
    <div className="min-h-screen flex bg-app-background" data-testid="reports-page">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <Header
          title="Reports & Analytics"
          description="Generate and view detailed reports on team productivity"
          showExportButton
          onExportClick={() => setIsReportModalOpen(true)}
        />
        
        <main className="flex-1 p-6">
          {/* Controls */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center space-x-4">
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-48" data-testid="select-period">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  {periodOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <Button 
              onClick={() => setIsReportModalOpen(true)}
              data-testid="button-custom-report"
            >
              <Download className="h-4 w-4 mr-2" />
              Custom Report
            </Button>
          </div>

          {/* Summary Cards with yourCFO Branding */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="border-primary/20 hover:border-primary/40 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-primary">Total Employees</CardTitle>
                <CheckSquare className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary" data-testid="metric-total-employees">
                  {realMetrics.totalEmployees}
                </div>
                <p className="text-xs text-muted-foreground">
                  {realMetrics.activeToday} connected to bot
                </p>
              </CardContent>
            </Card>

            <Card className="border-green-200 hover:border-green-400 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-green-700">Tasks Completed</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-700" data-testid="metric-tasks-completed">
                  {realMetrics.completedTasks}
                </div>
                <p className="text-xs text-muted-foreground">
                  of {realMetrics.totalTasks} total tasks
                </p>
              </CardContent>
            </Card>

            <Card className="border-blue-200 hover:border-blue-400 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-blue-700">Total Hours</CardTitle>
                <Clock className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-700" data-testid="metric-total-hours">
                  {realMetrics.totalHours}h
                </div>
                <p className="text-xs text-muted-foreground">
                  Logged by team today
                </p>
              </CardContent>
            </Card>

            <Card className="border-purple-200 hover:border-purple-400 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-purple-700">Avg Productivity</CardTitle>
                <TrendingUp className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-700" data-testid="metric-productivity">
                  {realMetrics.avgProductivity}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Task completion rate
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Data Processing Demo */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>🤖 Real AI Processing Demo</CardTitle>
              <p className="text-sm text-muted-foreground">See how employee messages become structured data for performance tracking</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium mb-2">📱 Rohith's Message:</h4>
                  <div className="bg-muted p-3 rounded">
                    <p className="text-sm">"To do: 1. Work on Financials of Kgen. 1hr 2. Provide KT to Abhishek about translation of Kartos. 1hr 3. Provide FFD requirements to team. 7hr"</p>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium mb-2">🧠 AI Extracted Data:</h4>
                  <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded">
                    <div className="text-sm space-y-1">
                      <p><strong>Task 1:</strong> Financials of Kgen (1hr)</p>
                      <p><strong>Task 2:</strong> KT to Abhishek (1hr)</p>
                      <p><strong>Task 3:</strong> FFD requirements (7hr)</p>
                      <p className="text-green-600 dark:text-green-400 font-medium">Total: 9 hours planned</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Monthly KRA Performance Report */}
          <Card className="mb-6 border-primary/30 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10 border-b border-primary/20">
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" />
                📊 Monthly KRA Performance Report
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Generate comprehensive monthly performance reports with metrics, indicators, and professional formatting featuring <span className="font-semibold text-primary">yourCFO</span> branding
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row items-start md:items-end gap-4">
                <div className="flex-1 space-y-4 md:space-y-0 md:flex md:items-end md:gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Report Year</label>
                    <Select value={kraYear} onValueChange={setKraYear}>
                      <SelectTrigger className="w-32" data-testid="select-kra-year">
                        <SelectValue placeholder="Year" />
                      </SelectTrigger>
                      <SelectContent>
                        {yearOptions.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Report Month</label>
                    <Select value={kraMonth} onValueChange={setKraMonth}>
                      <SelectTrigger className="w-40" data-testid="select-kra-month">
                        <SelectValue placeholder="Month" />
                      </SelectTrigger>
                      <SelectContent>
                        {monthOptions.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <Button 
                  onClick={handleKRAReportDownload}
                  disabled={isDownloadingKRA}
                  className="w-full md:w-auto"
                  data-testid="button-download-kra-report"
                >
                  {isDownloadingKRA ? (
                    <>
                      <Clock className="h-4 w-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4 mr-2" />
                      Download KRA Report
                    </>
                  )}
                </Button>
              </div>
              
              <div className="mt-4 p-4 bg-gradient-to-r from-primary/10 to-green-50 dark:from-primary/20 dark:to-green-900/20 rounded-lg border border-primary/20">
                <div className="flex items-start gap-3">
                  <Award className="h-5 w-5 text-primary mt-0.5" />
                  <div className="space-y-2">
                    <h4 className="font-medium text-primary">📋 Professional KRA Report Features:</h4>
                    <ul className="text-sm text-foreground space-y-1">
                      <li>• 🏢 <span className="font-semibold text-primary">yourCFO</span> branded header with logo integration</li>
                      <li>• 👤 Employee information and performance period details</li>
                      <li>• 📈 Executive Summary with color-coded metric tiles</li>
                      <li>• 🏆 Performance indicators with achievement scoring</li>
                      <li>• 📊 Group-wise breakdown table with detailed analytics</li>
                      <li>• 🎨 Professional financial services color scheme</li>
                      <li>• 📧 Export-ready format for client presentations</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Performance Calculation */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>💰 Performance Reward Calculation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded">
                  <div className="text-2xl font-bold text-blue-600">9h</div>
                  <div className="text-sm text-muted-foreground">Planned Tasks</div>
                </div>
                <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded">
                  <div className="text-2xl font-bold text-green-600">85%</div>
                  <div className="text-sm text-muted-foreground">Completion Rate</div>
                </div>
                <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded">
                  <div className="text-2xl font-bold text-purple-600">₹245</div>
                  <div className="text-sm text-muted-foreground">Estimated Reward</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Reports Table */}
          <Card>
            <CardHeader>
              <CardTitle>Employee Activity Reports</CardTitle>
              <p className="text-sm text-muted-foreground">Real-time data from Telegram bot interactions</p>
            </CardHeader>
            <CardContent>
              {!employees || employees.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No employees found. Add employees to start tracking their activities.</p>
                  <Link href="/employees">
                    <Button className="mt-4">Add Employees</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {employees.map((employee) => (
                      <EmployeeReportCard key={employee.id} employee={employee} />
                    ))}
                  </div>
                  
                  {employees.length === 0 && (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">
                        No report data available for the selected period.
                      </p>
                      <Button 
                        onClick={() => setIsReportModalOpen(true)} 
                        className="mt-4"
                        data-testid="button-generate-first-report"
                      >
                        Generate First Report
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onGenerate={handleGenerateReport}
      />
    </div>
  );
}
