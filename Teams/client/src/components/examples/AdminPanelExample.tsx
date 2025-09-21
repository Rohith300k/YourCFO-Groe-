import AdminPanel from '../admin/AdminPanel';

export default function AdminPanelExample() {
  const mockCurrentUser = {
    id: '1',
    fullName: 'Admin User',
    role: 'admin',
    teamId: '1'
  };

  return <AdminPanel currentUser={mockCurrentUser} />;
}