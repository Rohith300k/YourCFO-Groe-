import TeamProgressView from '../admin/TeamProgressView';

export default function TeamProgressViewExample() {
  const mockCurrentUser = {
    id: '1',
    fullName: 'Team Lead User',
    role: 'team_lead',
    teamId: '1'
  };

  return <TeamProgressView currentUser={mockCurrentUser} />;
}