import { useEffect, useState, type ReactNode } from 'react';
import { getLeaderboard, type LeaderboardEntry } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getLeaderboard()
      .then(({ leaderboard }) => { if (active) setEntries(leaderboard); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load leaderboard'); });
    return () => { active = false; };
  }, []);

  let content: ReactNode;
  if (error) content = <p role="alert">Unable to load leaderboard: {error}</p>;
  else if (entries === null) content = <p role="status">Loading leaderboard...</p>;
  else if (entries.length === 0) content = <p>No leaderboard rankings yet.</p>;
  else content = <ol>{entries.map((entry) =>
    <li key={entry.teamName}>{entry.teamName}: {entry.totalPoints} points</li>,
  )}</ol>;

  return <CapabilityCard title="Leaderboard" description="Compare team point totals." content={content} />;
}
