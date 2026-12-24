// components/posts/PostList.tsx

import {
  Alert,
  Stack,
} from "@mantine/core";

import { IconInfoCircle } from "@tabler/icons-react";

import { PostItem } from "./post-item";
import { useColorMap } from "../../theme/colorMap";
import { selectPostsEntities, useAppSelector } from "../../store/reducers/store";
import { useMemo } from "react";
import type { PostSort } from "../../types";



interface PostListProps {
  postIds: number[];
  postSort: PostSort;

  selectedPostId?: number;

  onPostSelect?: (
    postId: number //PostSummary
  ) => void;

  emptyMessage?: string;
}

export function PostList({
  postSort,
  postIds,
  selectedPostId,
  onPostSelect,
  emptyMessage = "No posts found.",
}: PostListProps) {
  const { POST_STATUS_COLORS, surfaceText } = useColorMap();
  const postEntities = useAppSelector(selectPostsEntities);

  const sortedPosts = useMemo(() => {
    return [...postIds].sort((a, b) => {
      const postA = postEntities[a];
      const postB = postEntities[b];

      if (!postA || !postB) return 0;
      switch (postSort) {
        case "newest":
          return postB.id - postA.id;

        case "oldest":
          return postA.id - postB.id;

        case "updated":
          return (
            new Date(postB.date).getTime() -
            new Date(postA.date).getTime()
          );

        default:
          return 0;
      }
    });
  }, [postIds, postEntities, postSort]);

  if (postIds.length === 0) {
    return (
      <Alert
        icon={<IconInfoCircle size={18} />}
        bg={POST_STATUS_COLORS[5]}
        c={surfaceText}
      >
        {emptyMessage}
      </Alert>
    );
  }

  return (
    <Stack
      c={surfaceText}
    >
      {sortedPosts.map((postId) => (
        <PostItem
          key={postId}
          postId={postId}
          selected={
            selectedPostId === postId
          }
          onClick={() =>
            onPostSelect?.(postId)
          }
        />
      ))}
    </Stack>
  );
}