import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import NotFound from "@/pages/not-found";
import AdminPanel from "@/pages/admin-panel";
import EmployeePortal from "@/pages/employee-portal";
import EmployeeDashboard from "@/pages/employee-dashboard";
import TimeTracking from "@/pages/time-tracking";
import MyProfile from "@/pages/my-profile";
import Dashboard from "@/pages/dashboard";
import SimpleLogin from "@/pages/simple-login";
import AuthTestPage from "@/pages/auth-test";
import Reports from "@/pages/reports";
import EmployeeDetails from "@/pages/employee-details";
import Tasks from "@/pages/tasks";
import TodosTable from "@/pages/todos-table";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isLoading, isAuthenticated } = useAuth();
  
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }
  
  if (!isAuthenticated) {
    return <SimpleLogin />;
  }
  
  return <Component />;
}

function RoleBasedRoute() {
  const { user, employee, hasAdminAccess } = useAuth();
  
  // Admin users get the admin panel
  if (hasAdminAccess && user) {
    return <AdminPanel />;
  }
  
  // Regular employees get the employee dashboard
  if (employee && !hasAdminAccess) {
    return <EmployeeDashboard />;
  }
  
  // Fallback to login if no clear role
  return <SimpleLogin />;
}

function Router() {
  return (
    <Switch>
      {/* Login */}
      <Route path="/login" component={SimpleLogin} />
      
      {/* Role-based routing for home */}
      <Route path="/" component={() => <ProtectedRoute component={RoleBasedRoute} />} />
      
      {/* Admin Routes */}
      <Route path="/admin" component={() => <ProtectedRoute component={AdminPanel} />} />
      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/reports" component={() => <ProtectedRoute component={Reports} />} />
      <Route path="/employees/:id" component={() => <ProtectedRoute component={EmployeeDetails} />} />
      <Route path="/employee-details/:id" component={() => <ProtectedRoute component={EmployeeDetails} />} />
      
      {/* Employee Routes */}
      <Route path="/employee" component={() => <ProtectedRoute component={EmployeeDashboard} />} />
      <Route path="/time-tracking" component={() => <ProtectedRoute component={TimeTracking} />} />
      <Route path="/tasks" component={() => <ProtectedRoute component={Tasks} />} />
      <Route path="/todos" component={() => <ProtectedRoute component={TodosTable} />} />
      <Route path="/my-profile" component={() => <ProtectedRoute component={MyProfile} />} />
      
      {/* Shared Routes */}
      <Route path="/portal" component={() => <ProtectedRoute component={EmployeePortal} />} />
      
      {/* Auth Test Page */}
      <Route path="/auth-test" component={AuthTestPage} />
      
      {/* 404 Page */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
