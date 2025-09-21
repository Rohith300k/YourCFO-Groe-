import UserCreation from '../admin/UserCreation';

export default function UserCreationExample() {
  const mockCurrentUser = {
    id: '1',
    fullName: 'Admin User',
    role: 'admin',
    teamId: '1'
  };

  return <UserCreation currentUser={mockCurrentUser} />;
}