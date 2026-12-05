// components/posts/PostItem.tsx

import {
  Badge,
  Card,
  Group,
  Stack,
  Text,
} from "@mantine/core";
import { PostStatus } from "./post-status";
import { parseISO } from 'date-fns';
import { useColorMap } from "../../theme/colorMap";
import { selectPostById, useAppSelector } from "../../store/reducers/store";
import { memo } from "react";

interface PostItemProps {
  postId: number;
  selected?: boolean;

  onClick?: () => void;
}

export const PostItem = memo(function PostItem({
  postId,
  selected,
  onClick,
}: PostItemProps) {
  const { buttonColors, surfaceBg, surfaceText } = useColorMap();
  const post = useAppSelector(
    state =>
      selectPostById(
        state,
        postId
      )
  );

  if (!post) {
    return null;
  }
  const date = parseISO(post.date);

  return (
    <Card
      withBorder
      radius="md"
      shadow={selected ? "sm" : undefined}
      p="md"
      onClick={onClick}
      style={{
        cursor: "pointer",
        borderWidth: selected ? 2 : 1,
      }}
      bg={surfaceBg}
      c={surfaceText}
    >
      <Group justify="space-between" align="center">
        <Stack gap={2}>
          <Text fw={600}>
            {post.title}
          </Text>

          <Text size="sm" c="dimmed">
            {date.toLocaleString()}
          </Text>
        </Stack>

        <Group>
          <PostStatus status={post.status} />

          {post.status === "Live" && post.renderStatus === "Pending" && (
            <Badge color={buttonColors.warning}>
              Rendering...
            </Badge>
          )}

        </Group>

      </Group>
    </Card>
  );
});
