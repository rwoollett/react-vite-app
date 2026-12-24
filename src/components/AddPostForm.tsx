import React, { useEffect, useState, type FormEvent } from 'react';
import { Stack, Paper, Text, TextInput, Button, Grid, Skeleton } from '@mantine/core';
import ModeratedTextarea from './ModerationTextarea';
import { useNavigate } from 'react-router-dom';
import { unwrapResult } from '@reduxjs/toolkit';
import { useColorMap } from '../theme/colorMap';

import {
  selectIdByAuth,
  useAppDispatch,
  useAppSelector
} from '../store/reducers/store';

import { addNewPost } from '../store/api/postsSlice';
import { fetchAuthor } from '../store/api/authorUsersSlice';
import { ROUTES } from '../resources/routes-constants';
import { useWebSocket } from '../hooks/use-websocket-context';

const AddPostForm: React.FC<{ email: string }> = ({ email }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { gatewayWsId } = useWebSocket();
  
  const postUserByAuthIdStatus = useAppSelector(state => state.postusers.status);
  const authUser = useAppSelector(state => selectIdByAuth(state, email));

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [author, setAuthor] = useState('');

  const { buttonText, surfaceBg, surfaceText } = useColorMap();

  const canSave =
    title.trim().length > 0 &&
    content.trim().length > 0 &&
    authUser.length > 0 &&
    authUser[0].id;

  useEffect(() => {
    if (postUserByAuthIdStatus === 'idle' && gatewayWsId) {
      dispatch(fetchAuthor({ wsId: gatewayWsId }));
    }
  }, [dispatch, gatewayWsId, postUserByAuthIdStatus, email]);

  useEffect(() => {
    if (authUser.length) {
      setAuthor(authUser[0].name);
    }
  }, [authUser]);

  if (postUserByAuthIdStatus === 'failed') {
    navigate({pathname: ROUTES.LIVEPOSTS_ROUTE, search: location.search});
  }

  // Skeleton loader
  if (postUserByAuthIdStatus === 'idle' || postUserByAuthIdStatus === 'loading') {
    return (
      <Paper shadow="sm" radius="md" p="lg" bg={surfaceBg} c={surfaceText}>
        <Text size="lg" mb="md">Live Posts</Text>
        <Stack>
          <Skeleton height={30} radius="sm" />
          <Skeleton height={30} radius="sm" />
          <Skeleton height={200} radius="sm" />
          <Skeleton height={40} radius="sm" />
        </Stack>
      </Paper>
    );
  }

  const onSavePostClicked = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canSave && gatewayWsId) {
      try {
        const resultAction = await dispatch(
          addNewPost({ title, content, wsId: gatewayWsId })
        );
        unwrapResult(resultAction);
        navigate({pathname: ROUTES.LIVEPOSTS_ROUTE, search: location.search});
      } catch (err) {
        console.error('Failed to save the post: ', err);
      }
    }
  };

  return (
    <Paper shadow="sm" radius="md" p="lg" bg={surfaceBg} c={surfaceText}>
      <Text size="lg" mb="md">Live Posts – Create Post</Text>

      <form onSubmit={onSavePostClicked}>
        <Grid gap="xl">

          {/* LEFT SIDE */}
          <Grid.Col span={{ base: 12, md: 4 }}>
            <TextInput
              label="Post Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <TextInput
              label="Author"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              readOnly
              mt="md"
            />
          </Grid.Col>

          {/* RIGHT SIDE */}
          <Grid.Col span={{ base: 12, md: 8 }}>
            <ModeratedTextarea onValueChange={setContent} />
          </Grid.Col>

          {/* FOOTER BUTTON */}
          <Grid.Col span={12}>
            <Button c={buttonText} type="submit" disabled={!canSave}>
              Create
            </Button>
          </Grid.Col>

        </Grid>
      </form>
    </Paper>
  );
};

export default AddPostForm;
