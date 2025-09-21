import TeamManagement from '../admin/TeamManagement';

export default function TeamManagementExample() {
  const mockCurrentUser = {
    id: '1',
    fullName: 'Admin User',
    role: 'admin',
    teamId: '1'
  };

  return <TeamManagement isAdmin={true} currentUser={mockCurrentUser} />;
}