import { createReducer } from '@reduxjs/toolkit'
import { setPostSort, setContents, addCountdown, removeCountdown, upsertDraftTitle, upsertDraftContent, initializeDraft } from '../actions/data'
import { type CountdownTimer } from '../../types/countdown'
import type { PostEdit, PostSort } from '../../types';
import { addNewPost, updatePost } from '../api/postsSlice';

interface DataReducer {
  timers: CountdownTimer[];
  contents: string[];
  postDraft: PostEdit;

  postSort: {
    publicPosts: PostSort;
    myPosts: PostSort;
  };
}

const initialState: DataReducer = {
  postDraft: { mode: "create", content: "", title: "", dirty: true },
  timers: [],
  contents: [],

  postSort: {
    publicPosts: "newest",
    myPosts: "newest",
  },
};

const dataReducer = createReducer<DataReducer>(initialState, (builder) => {
  builder.addCase(addCountdown, (state, action) => {
    if (state.timers) {
      state.timers.push(action.payload);
    } else {
      state.timers = [action.payload];
    }
  }).addCase(removeCountdown, (state, action) => {
    const indexRemove = state.timers.findIndex((item) => item.id === action.payload.id);
    state.timers.splice(indexRemove, 1);
  }).addCase(setContents, (state, action) => {
    state.contents = action.payload;
  }).addCase(initializeDraft, (state, action) => {
    const { mode, postId, title, content } = action.payload;
    state.postDraft = { mode, postId, title, content, dirty: true };
  }).addCase(upsertDraftTitle, (state, action) => {
    const title = action.payload;
    state.postDraft.title = title;
    state.postDraft.dirty = true;
  }).addCase(upsertDraftContent, (state, action) => {
    const content = action.payload;
    state.postDraft.content = content;
    state.postDraft.dirty = true;
  }).addCase(addNewPost.fulfilled, (state, _action) => {
    state.postDraft.title = '';
    state.postDraft.content = '';
    state.postDraft.dirty = false;
  }).addCase(updatePost.fulfilled, (state, _action) => {
    state.postDraft.title = '';
    state.postDraft.content = '';
    state.postDraft.dirty = false;
  }).addCase(setPostSort, (state, action) => {
    const { list, sort } = action.payload;
    state.postSort[list] = sort;
  });
});

export default dataReducer;
