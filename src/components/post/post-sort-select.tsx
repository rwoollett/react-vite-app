import { Group, Select, Text } from "@mantine/core";
import { usePostSort, type PostListType } from "../../hooks/use-post-sort";

interface PostSortSelectProps {
  listType: PostListType;
}

export function PostSortSelect({ listType }: PostSortSelectProps) {
  const { postSort, changeSort } = usePostSort(listType);

  return (
    <Group gap="xs" align="center">
      <Text size="sm" fw={500}>
        Sort posts:
      </Text>

      <Select
        size="sm"
        w={180}
        value={postSort}
        checkIconPosition="right"
        withAlignedLabels
        allowDeselect={false}
        aria-label="Sort posts"
        onChange={(value) => {
          if (
            value === "newest" ||
            value === "updated" ||
            value === "oldest"
          ) {
            changeSort(value);
          }
        }}
        data={[
          { value: "newest", label: "Newest created" },
          { value: "updated", label: "Recently updated" },
          { value: "oldest", label: "Oldest created" },
        ]}
      />
    </Group>
  );
}