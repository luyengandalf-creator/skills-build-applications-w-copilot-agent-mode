import { useEffect, useState, type ReactNode } from 'react';
import { getActivities, type Activity } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getActivities()
      .then(({ activities }) => { if (active) setActivities(activities); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load activities'); });
    return () => { active = false; };
  }, []);

  let content: ReactNode;
  if (error) content = <p role="alert">Unable to load activities: {error}</p>;
  else if (activities === null) content = <p role="status">Loading activities...</p>;
  else if (activities.length === 0) content = <p>No activities yet.</p>;
  else content = <ul>{activities.map((activity, index) =>
    <li key={`${activity.type}-${index}`}>{activity.type}: {activity.minutes} minutes, {activity.points} points</li>,
  )}</ul>;

  return <CapabilityCard title="Activities" description="Track student activity minutes and points." content={content} />;
}
