import {werdApiRequest} from './werdApi';

export type Werd = {
  _id: string;
  order: number;
  surah: number;
  range: {from: number; to: number};
};

export type CompletedWerd = Werd & {completedAt: string};

export type RevisionPlan = {
  _id: string;
  userId: string;
  dailyCapacity: number;
  /** Weekdays (0=Sunday..6=Saturday) the user revises. Absent on old servers. */
  revisionDays?: number[];
  incompleteAwrad: Werd[];
  completedAwrad: CompletedWerd[];
};

export const getRevisionPlan = () =>
  werdApiRequest<RevisionPlan>('/revision-plan');

// revisionDays is optional: omitting it keeps the plan's current days (a new
// plan defaults to every day). Days never change the pages per werd.
export const generateRevisionPlan = (
  dailyCapacity: number,
  revisionDays?: number[],
) =>
  werdApiRequest<RevisionPlan>('/revision-plan/generate', {
    method: 'POST',
    data: revisionDays ? {dailyCapacity, revisionDays} : {dailyCapacity},
  });

export const updatePlanCapacity = (
  dailyCapacity: number,
  revisionDays?: number[],
) =>
  werdApiRequest<RevisionPlan>('/revision-plan/capacity', {
    method: 'PUT',
    data: revisionDays ? {dailyCapacity, revisionDays} : {dailyCapacity},
  });

export type PlanStatus = 'active' | 'finished' | 'no-plan';

export type CurrentWerdResponse = {
  /** Absent on old servers: treat as every day. */
  revisionDays?: number[];
  current: {werd: Werd | CompletedWerd; isCompleted: boolean} | null;
  next: Werd | null;
  planStatus: PlanStatus;
};

export type CompleteWerdResponse = {
  werd: Werd | CompletedWerd;
  status: 'completed';
  alreadyCompleted: boolean;
};

export const getCurrentWerd = () =>
  werdApiRequest<CurrentWerdResponse>('/revision-plan/current');

export const completeWerd = (werdId: string) =>
  werdApiRequest<CompleteWerdResponse>('/revision-plan/complete', {
    method: 'POST',
    data: {werdId},
  });
