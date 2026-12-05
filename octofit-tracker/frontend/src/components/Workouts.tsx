import { useEffect, useState, type ReactNode } from 'react';
import { getWorkoutSuggestions, type WorkoutSuggestion } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<WorkoutSuggestion[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getWorkoutSuggestions('mona@example.com')
      .then(({ suggestions }) => { if (active) setSuggestions(suggestions); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load workout suggestions'); });
    return () => { active = false; };
  }, []);

  let content: ReactNode;
  if (error) content = <p role="alert">Unable to load workout suggestions: {error}</p>;
  else if (suggestions === null) content = <p role="status">Loading workout suggestions...</p>;
  else if (suggestions.length === 0) content = <p>No workout suggestions available.</p>;
  else content = <ul>{suggestions.map((suggestion, index) =>
    <li key={`${suggestion.title}-${index}`}><strong>{suggestion.title}</strong>{suggestion.reason ? `: ${suggestion.reason}` : ''}</li>,
  )}</ul>;

  return <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." content={content} />;
}
