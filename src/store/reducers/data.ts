import { createReducer } from '@reduxjs/toolkit'
import { setContents, addCountdown, removeCountdown, upsertDraftTitle, upsertDraftContent } from '../actions/data'
import { type CountdownTimer } from '../../types/countdown'
import type { PostEdit } from '../../types';
import { addNewPost, updatePost } from '../api/postsSlice';

interface DataReducer {
  timers: CountdownTimer[];
  contents: string[];
  postDraft: PostEdit;
}

const initialState: DataReducer = {
  postDraft: { content: "", title: "", dirty: true },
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
  builder.addCase(upsertDraftTitle, (state, action) => {
    const title = action.payload;
    if (state.postDraft) {
      state.postDraft.title = title;
      state.postDraft.dirty = false;
    } else {
      state.postDraft = {content: "", title, dirty: false};
    }
  });
  builder.addCase(upsertDraftContent, (state, action) => {
    const content = action.payload;
    if (state.postDraft) {
      state.postDraft.content = content;
      state.postDraft.dirty = false;
    } else {
      state.postDraft = {content, title: "", dirty: false};
    }
  });
  builder.addCase(addNewPost.fulfilled, (state, _action) => {
    if (state.postDraft) {
      state.postDraft.dirty = true;
    } else {
      state.postDraft = {content: "", title: "", dirty: true};
    }
  });
  builder.addCase(updatePost.fulfilled, (state, _action) => {
    if (state.postDraft) {
      state.postDraft.dirty = true;
    } else {
      state.postDraft = {content: "", title: "", dirty: true};
    }
  });
});

export default dataReducer;
