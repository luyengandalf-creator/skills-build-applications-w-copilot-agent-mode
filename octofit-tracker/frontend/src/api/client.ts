// Relative /api paths go through the Vite dev proxy, so port 8000 never needs to be public.
export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export async function getJson<T>(path: string): Promise<T> {
  const normalizedBase = apiBaseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${normalizedBase}${normalizedPath}`);
  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json() as { message?: string; error?: string };
      detail = body.message ?? body.error ?? '';
    } catch {
      // Preserve the HTTP status when the response has no JSON body.
    }
    throw new Error(detail ? `Unable to complete request: ${detail}` : `Unable to complete request (HTTP ${response.status})`);
  }
  return response.json() as Promise<T>;
}

export type Activity = {
  type: string;
  minutes: number;
  points: number;
};

export type Team = {
  name: string;
  members: string[];
};

export type LeaderboardEntry = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

export type WorkoutSuggestion = {
  title: string;
  focus?: string;
  reason?: string;
};

export function getActivities() {
  return getJson<{ activities: Activity[] }>('/api/activities');
}

export function getTeams() {
  return getJson<{ teams: Team[] }>('/api/teams');
}

export function getLeaderboard() {
  return getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard');
}

export function getWorkoutSuggestions(userEmail: string) {
  return getJson<{ suggestions: WorkoutSuggestion[] }>(
    `/api/workouts/suggestions/${encodeURIComponent(userEmail)}`,
  );
}
