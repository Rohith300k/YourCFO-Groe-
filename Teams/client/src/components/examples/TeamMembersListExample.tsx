import { useState } from 'react';
import TeamMembersList from '../admin/TeamMembersList';

export default function TeamMembersListExample() {
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  
  const mockCurrentUser = {
    id: '1',
    fullName: 'Admin User',
    role: 'admin',
    teamId: '1'
  };

  return (
    <TeamMembersList 
      currentUser={mockCurrentUser}
      selectedTeam={selectedTeam}
      onTeamSelect={setSelectedTeam}
    />
  );
}