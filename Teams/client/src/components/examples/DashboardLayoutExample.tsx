import { useState } from 'react';
import DashboardLayout from '../layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function DashboardLayoutExample() {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  const mockCurrentUser = {
    id: '1',
    fullName: 'John Admin',
    role: 'admin',
    teamId: '1',
    teamName: 'Frontend Team'
  };

  const handleLogout = () => {
    console.log('Logout clicked');
  };

  return (
    <DashboardLayout
      currentUser={mockCurrentUser}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={handleLogout}
    >
      <Card>
        <CardHeader>
          <CardTitle>Welcome to TeamTracker</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Current tab: {activeTab}</p>
          <p>This is the main content area. Different components will be rendered here based on the active tab.</p>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}