import React, { useEffect, useState } from 'react';
import type { LivePostPage } from '../types';
import homepage from '../homepage.json';
import { http } from '../utility/fetchData';
import Banner from '../components/Banner';
import PostsComponent from '../components/PostsComponent';
import { Button, Select } from '@mantine/core';
import { useAppDispatch } from '../store/reducers/store';
import { useNavigate } from 'react-router';
import { ROUTES } from '../resources/routes-constants';
import { refetchAuthor } from '../store/api/authorUsersSlice';
import useSignedInAuthorize from '../hooks/use-signedin-authenticate';
import { Box, Paper, Group, Text } from '@mantine/core';
import { useColorMap } from '../theme/colorMap';
import { usePostSort } from "../hooks/use-post-sort";

const LivePosts: React.FC = () => {
  const { isLoggedIn } = useSignedInAuthorize();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isFetching, setIsFetching] = useState(true);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { buttonColors, surfaceBg, surfaceText } = useColorMap();
  const { postSort, changeSort } = usePostSort("publicPosts");


  // Fetch homepage content
  useEffect(() => {
    (async () => {
      try {
        const response = await http<LivePostPage>(
          `${import.meta.env.VITE_LIVEPOSTS_URL}/api/v1/liveposts/homepage`,
          { method: "GET" }
        );

        setTitle(response.title);
        setDescription(response.description);
      } catch (_err) {
        const { title, description } = homepage.homepage;
        setTitle(title);
        setDescription(description);
      } finally {
        setIsFetching(false);
      }
    })();
  }, []);

  const toMyPostsPage = () => {
    dispatch(refetchAuthor());
    navigate(`${ROUTES.LIVEPOSTS_ROUTE}/myposts`);
  };

  if (isFetching) {
    return <Text p="md">Fetching home page ...</Text>;
  }

  return (
    <>
      <Banner title={title} desc={description} />

      <Box bg={surfaceBg} c={surfaceText} p="xs">

        {/* Header Section */}
        <Paper
          shadow="md"
          radius="md"
          p="xs"
          mb="lg"
          bg={surfaceBg}
          c={surfaceText}
        >
          <Group justify="space-between" align="center" mb="md" wrap="wrap">
            <Group gap="xs" align="center">
              {isLoggedIn && (
                <Button
                  type="button"
                  color={buttonColors.secondary}
                  variant='outline'
                  onClick={toMyPostsPage}
                >
                  My Posts
                </Button>)
              }

              <Text size="sm" fw={500}>
                Sort posts:
              </Text>

              <Select
                size="sm"
                w={180}
                value={postSort}
                checkIconPosition="right"
                withAlignedLabels
                onChange={(value) => {
                  if (!value) return;
                  changeSort(value);
                }}
                data={[
                  { value: "newest", label: "Newest created" },
                  { value: "updated", label: "Recently updated" },
                  { value: "oldest", label: "Oldest created" },
                ]}
                aria-label="Sort posts"
              />
            </Group>

          </Group>
        </Paper>

        {/* Posts Section */}
        <PostsComponent postSort={postSort} />

      </Box>
    </>
  );
};

export default LivePosts;
