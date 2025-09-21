import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

export default function AuthTestPage() {
  const { user, login, logout, isAuthenticated, hasAdminAccess } = useAuth();
  const { toast } = useToast();
  const [phoneNumber, setPhoneNumber] = useState('6304079325');
  const [testResults, setTestResults] = useState<string[]>([]);

  const testAdminEndpoint = async () => {
    try {
      const response = await apiRequest('GET', '/api/admin/users');
      const users = await response.json();
      addTestResult(`✅ Admin endpoint works: Found ${users.length} users`);
    } catch (error) {
      addTestResult(`❌ Admin endpoint failed: ${error}`);
    }
  };

  const testPublicEndpoint = async () => {
    try {
      const response = await apiRequest('GET', '/api/employees');
      const employees = await response.json();
      addTestResult(`✅ Public endpoint works: Found ${employees.length} employees`);
    } catch (error) {
      addTestResult(`❌ Public endpoint failed: ${error}`);
    }
  };

  const testLogin = async () => {
    try {
      await login(phoneNumber);
      addTestResult(`✅ Login successful for ${phoneNumber}`);
    } catch (error) {
      addTestResult(`❌ Login failed: ${error}`);
    }
  };

  const addTestResult = (result: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${result}`]);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Authentication System Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Authentication Status */}
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded">
            <h3 className="font-semibold mb-2">Current Auth Status:</h3>
            <div className="space-y-2">
              <div>Authenticated: <Badge variant={isAuthenticated ? "default" : "destructive"}>{isAuthenticated ? "Yes" : "No"}</Badge></div>
              <div>Has Admin Access: <Badge variant={hasAdminAccess ? "default" : "destructive"}>{hasAdminAccess ? "Yes" : "No"}</Badge></div>
              {user && <div>User: {user.fullName} ({user.role})</div>}
            </div>
          </div>

          {/* Login Test */}
          {!isAuthenticated && (
            <div className="space-y-2">
              <Label>Test Credentials</Label>
              <div className="flex gap-2">
                <Input 
                  placeholder="Username" 
                  value={credentials.username}
                  onChange={(e) => setCredentials(prev => ({ ...prev, username: e.target.value }))}
                />
                <Input 
                  placeholder="Password" 
                  type="password"
                  value={credentials.password}
                  onChange={(e) => setCredentials(prev => ({ ...prev, password: e.target.value }))}
                />
                <Button onClick={testLogin} data-testid="button-test-login">Test Login</Button>
              </div>
            </div>
          )}

          {/* Test Buttons */}
          <div className="flex gap-2 flex-wrap">
            <Button onClick={testPublicEndpoint} data-testid="button-test-public">Test Public Endpoint</Button>
            <Button onClick={testAdminEndpoint} data-testid="button-test-admin">Test Admin Endpoint</Button>
            {isAuthenticated && <Button onClick={logout} variant="outline" data-testid="button-logout">Logout</Button>}
          </div>

          {/* Test Results */}
          <div className="space-y-2">
            <h3 className="font-semibold">Test Results:</h3>
            <div className="bg-black text-green-400 p-3 rounded font-mono text-sm max-h-64 overflow-y-auto">
              {testResults.length === 0 ? "No tests run yet..." : testResults.map((result, i) => (
                <div key={i}>{result}</div>
              ))}
            </div>
          </div>

          {/* Demo Credentials */}
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded">
            <h3 className="font-semibold mb-2">Available Test Credentials:</h3>
            <div className="space-y-1 text-sm">
              <div>admin / admin123 (Admin role)</div>
              <div>teamlead / teamlead123 (Team Lead role)</div>
              <div>john.doe / user123 (User role)</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}