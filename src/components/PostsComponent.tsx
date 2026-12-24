import { useEffect, useMemo } from 'react';
import { Box, Text, Stack } from '@mantine/core';
import { useColorMap } from '../theme/colorMap';
import { selectPostIds, selectPostsEntities, useAppDispatch, useAppSelector } from '../store/reducers/store';
import { fetchPosts } from '../store/api/postsSlice';
import PostCard from './PostCard';
import PostCardSkeleton from './PostCardSkeleton';
import type { PostSort } from '../types/livePosts';

interface PostComponentProps {
  postSort: PostSort;
}

function PostsComponent({ postSort }: PostComponentProps) {
  const dispatch = useAppDispatch();

  const postEntities = useAppSelector(selectPostsEntities);
  const postIds = useAppSelector(selectPostIds);
  const postStatus = useAppSelector((state) => state.posts.status);
  const error = useAppSelector((state) => state.posts.error);

  const { surfaceBg, surfaceText } = useColorMap();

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

  useEffect(() => {
    if (postStatus === 'idle') {
      dispatch(fetchPosts());
    }
  }, [postStatus, dispatch]);

  let content;

  if (postStatus === 'loading') {
    content = Array.from({ length: 3 }).map((_, i) => <PostCardSkeleton key={i} />);

  } else if (postStatus === 'succeeded') {
    content = sortedPosts.map((id) => (
      <PostCard key={id} postId={id} />
    ));

  } else if (postStatus === 'failed') {
    content = (
      <Text p="md" c="red">
        {error}
      </Text>
    );
  }

  return (
    <Box bg={surfaceBg} c={surfaceText} size="xl">
      <Stack gap="xs">{content}</Stack>
    </Box>
  );
}

export default PostsComponent;
