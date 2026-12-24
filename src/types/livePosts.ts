
export type LivePostPage = {
  title: string;
  description: string;
  navCards: FlashCard[];
  popularCards: FlashCard[];
  isFetching: boolean;
};

// types/post.ts

export type PostStatusType =
  | "Creating"
  | "PendingModeration"
  | "Live"
  | "Rejected";

export type PrerenderStatus =
  | 'Pending'
  | 'Completed'
  | 'Failed';

export interface PostSummary {
  id: number;
  title: string;
  date: Date | string;
  status: PostStatusType;
}

export type Post = {
  id: number;
  date: string;
  title: string;
  content: string;
  draftTitle: string;
  draftContent: string;
  userId: number;
  userName: string;
  slug: string;
  reactions: ReactionEmojiCount;
  status: PostStatusType;
  renderStatus: PrerenderStatus;

}

export type WorkflowMode =
  | "create"
  | "update";

export type PostEdit = {
  mode: WorkflowMode;
  postId?: number;
  title: string;
  content: string;
  dirty: boolean; // true when the PostEdit is not saved to DB with addPost or updatePost action
}

export type PostCreate = {
  title: string;
  content: string;
  wsId: string;
}

export type PostUpdate = {
  title: string;
  content: string;
  postId: number;
  wsId: string;
}

export type PostStage = {
  id: number;
  slug: string;
}

export type UserCreated = {
  wsId: string;
}

export type PostStatusChanged = {
  postId: number;
  authorUserId: number;
  status: PostStatusType;
  slug: string;
  wsId: string;
}

export type ModerateResult = {
  id: string;
  wsId: string;
  seq: number;
  purpose: string;
  isRejected: boolean;
  score: number;
  classIndex: number;
  label: string;
  probabilities: number[];
  matchedLabels: string[];
}

export type AuthorUser = {
  id: number;
  authUserEmail: string;
  authUserId: string;
  name: string;
}

export type AddPost = {
  title: string;
  content: string;
  userId: number;
}

export type ReactPost = {
  postId: number;
  reaction: string;
}

export type FlashCard = {
  title: string;
  catchPhrase: string;
  link?: {
    to: string;
    text: string;
  } | undefined;
  author?: string | undefined;
  timeAgo?: string | undefined;
  reactEmoji?: ReactionEmojiCount | undefined;
};

export interface ReactionEmoji {
  [key: string]: string;
}

export interface ReactionEmojiCount {
  [key: string]: number;
}

export type PostSort = "newest" | "updated" | "oldest";

interface ReactEnv {
  [key: string]: string;
}

declare global {
  interface Window {
    ENV?: ReactEnv;
  }
}

export type WSLivePostMessage =
  | { subject: "liveposts_post_Stage"; payload: PostStage }
  | { subject: "liveposts_post_StatusChanged"; payload: PostStatusChanged }
  | { subject: "liveposts_user_Created"; payload: UserCreated }
  | { subject: "liveposts_moderate_Result"; payload: ModerateResult };

export type CreateStatus =
  | "idle"
  | "creating"
  | "created"
  | "rejected"
  | "error";
