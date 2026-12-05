import { useEffect, useState, type ReactNode } from 'react';
import { getTeams, type Team } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getTeams()
      .then(({ teams }) => { if (active) setTeams(teams); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load teams'); });
    return () => { active = false; };
  }, []);

  let content: ReactNode;
  if (error) content = <p role="alert">Unable to load teams: {error}</p>;
  else if (teams === null) content = <p role="status">Loading teams...</p>;
  else if (teams.length === 0) content = <p>No teams available.</p>;
  else content = <ul>{teams.map((team, index) => <li key={`${team.name}-${index}`}>{team.name} ({team.members.length} members)</li>)}</ul>;

  return <CapabilityCard title="Teams" description="Manage teams and members." content={content} />;
}
