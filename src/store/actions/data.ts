import { createAction } from '@reduxjs/toolkit';
import { type CountdownTimer } from '../../types/countdown';
import type { PostSort, WorkflowMode } from '../../types';

export const setContents = createAction<string[]>('data/setContents')

export const addCountdown = createAction<CountdownTimer>('data/addCountdown')
export const removeCountdown = createAction<CountdownTimer>('data/removeCountdown')

export const initializeDraft = createAction<{ mode: WorkflowMode, postId?: number; title: string; content: string }>('data/initializeDraft')
export const upsertDraftTitle = createAction<string>('data/addDraftTitle')
export const upsertDraftContent = createAction<string>('data/addDraftContent')

export const setPostSort = createAction<{
    list: "publicPosts" | "myPosts";
    sort: PostSort;
}>("data/setPostSort");