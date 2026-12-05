import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw badRequest('Activity input is required');

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };
  if (typeof userId !== 'string' || !mongoose.isValidObjectId(userId)) throw badRequest('A valid userId is required');
  if (typeof teamId !== 'string' || !mongoose.isValidObjectId(teamId)) throw badRequest('A valid teamId is required');
  if (typeof type !== 'string' || type.trim().length === 0) throw badRequest('Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) throw badRequest('Minutes must be a positive number');

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id'),
    Team.findById(teamId).select('_id'),
  ]);
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });
  if (!team) throw Object.assign(new Error('Team not found'), { status: 404 });

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw badRequest('Team input is required');

  const { name, mascot, members } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };
  if (typeof name !== 'string' || name.trim().length === 0) throw badRequest('Team name is required');
  if (typeof mascot !== 'string' || mascot.trim().length === 0) throw badRequest('Team mascot is required');

  let memberIds: mongoose.Types.ObjectId[] = [];
  if (members !== undefined) {
    if (!Array.isArray(members)) throw badRequest('Team members must be an array');
    if (members.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))) {
      throw badRequest('Team members must contain valid user IDs');
    }
    memberIds = [...new Set(members as string[])].map((member) => new mongoose.Types.ObjectId(member));
  }

  if (memberIds.length > 0) {
    const existingMembers = await User.find({ _id: { $in: memberIds } }).select('_id');
    if (existingMembers.length !== memberIds.length) throw Object.assign(new Error('One or more team members were not found'), { status: 404 });
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    { $sort: { totalPoints: -1, _id: 1 } },
  ]);

  if (totals.length === 0) return [];

  const teams = await Team.find({
    _id: { $in: totals.map((entry: { _id: mongoose.Types.ObjectId }) => entry._id) },
  }).select('_id name').lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .filter((entry: { _id: mongoose.Types.ObjectId }) => teamNames.has(entry._id.toString()))
    .map((entry: { _id: mongoose.Types.ObjectId; totalPoints: number }, index: number) => ({
      teamName: teamNames.get(entry._id.toString()),
      totalPoints: entry.totalPoints,
      rank: index + 1,
    }));
}

export async function suggestWorkouts(userEmail: string) {
  const normalizedEmail = userEmail.trim().toLowerCase();
  if (!normalizedEmail) throw Object.assign(new Error('User email is required'), { status: 400 });

  const user = await User.findOne({ email: normalizedEmail }).lean();
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityFocus = recentActivity?.type === 'run' || recentActivity?.type === 'cycle'
    ? 'endurance'
    : recentActivity?.type === 'strength'
      ? 'strength'
      : recentActivity?.type === 'walk'
        ? 'mobility'
        : undefined;
  const focus = activityFocus ?? (typeof user.fitnessGoal === 'string' ? user.fitnessGoal.trim().toLowerCase() : undefined);

  const workouts = await Workout.find().lean();
  const ordered = [...workouts].sort((left, right) => {
    if (!focus) return 0;
    const leftMatch = left.focus?.toLowerCase() === focus ? 0 : 1;
    const rightMatch = right.focus?.toLowerCase() === focus ? 0 : 1;
    return leftMatch - rightMatch;
  });

  return ordered.map((workout) => ({
    ...workout,
    reason: recentActivity
      ? `Matches your recent ${recentActivity.type} activity${focus ? ` and ${focus} goal` : ''}.`
      : focus
        ? `Matches your ${focus} fitness goal.`
        : 'Suggested for your activity profile.',
  }));
}

export { User };
