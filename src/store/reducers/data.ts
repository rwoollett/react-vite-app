import { createReducer } from '@reduxjs/toolkit'
import { setContents, addCountdown, removeCountdown, upsertDraftTitle, upsertDraftContent, initializeDraft } from '../actions/data'
import { type CountdownTimer } from '../../types/countdown'
import type { PostEdit } from '../../types';
import { addNewPost, updatePost } from '../api/postsSlice';

interface DataReducer {
  timers: CountdownTimer[];
  contents: string[];
  postDraft: PostEdit;
}

const initialState: DataReducer = {
  postDraft: { mode: "create", content: "", title: "", dirty: true },
  timers: [],
  contents: [],
};

const dataReducer = createReducer<DataReducer>(initialState, (builder) => {
  builder.addCase(addCountdown, (state, action) => {
    if (state.timers) {
      state.timers.push(action.payload);
    } else {
      state.timers = [action.payload];
    }
  });
  builder.addCase(removeCountdown, (state, action) => {
    const indexRemove = state.timers.findIndex((item) => item.id === action.payload.id);
    state.timers.splice(indexRemove, 1);
  });
  builder.addCase(setContents, (state, action) => {
    state.contents = action.payload;
  });
  builder.addCase(initializeDraft, (state, action) => {
    const { mode, postId, title, content } = action.payload;
    state.postDraft = { mode, postId, title, content, dirty: true };
  });
  builder.addCase(upsertDraftTitle, (state, action) => {
    const title = action.payload;
    state.postDraft.title = title;
    state.postDraft.dirty = true;
  });
  builder.addCase(upsertDraftContent, (state, action) => {
    const content = action.payload;
    state.postDraft.content = content;
    state.postDraft.dirty = true;
  });
  builder.addCase(addNewPost.fulfilled, (state, _action) => {
    console.log('addNewPost.fulfilled');
    //state.postDraft.postId = undefined,
    state.postDraft.title = '';
    state.postDraft.content = '';
    state.postDraft.dirty = false;
  });
  builder.addCase(updatePost.fulfilled, (state, _action) => {
    console.log('updatePost.fulfilled');
    //state.postDraft.postId = undefined,
    state.postDraft.title = '';
    state.postDraft.content = '';
    state.postDraft.dirty = false;
    console.log('updatePost.fulfilled', state.postDraft.dirty);
  });
});

export default dataReducer;
