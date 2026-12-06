import { createAction } from '@reduxjs/toolkit';
import { type CountdownTimer } from '../../types/countdown';

export const setContents = createAction<string[]>('data/setContents')

export const addCountdown = createAction<CountdownTimer>('data/addCountdown')
export const removeCountdown = createAction<CountdownTimer>('data/removeCountdown')

export const upsertDraftTitle = createAction<string>('data/addDraftTitle')
export const upsertDraftContent = createAction<string>('data/addDraftContent')
