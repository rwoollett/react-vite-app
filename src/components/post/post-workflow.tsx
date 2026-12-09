'use client'

import { Alert, Container, Paper, Stack, Skeleton } from '@mantine/core'
import { IconAlertCircle } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import {
  type ModerationCategory,
  type CategoryScore,
  type ModerationStatus,
  getOverallRisk,
  getEditableTitle,
  getEditableContent
} from '../../lib/moderation'
import { PostForm } from './post-form'
import { PostWorkflowHeader } from './post-workflow-header'
import { v4 as uuidv4 } from "uuid";
import { useWebSocket } from "../../hooks/use-websocket-context";
import type { CreateStatus, ModerateResult, WorkflowMode } from "../../types";
import { http } from "../../utility/fetchData";

import {
  selectIdByAuth,
  selectPostById,
  useAppDispatch,
  useAppSelector
} from '../../store/reducers/store';
import { fetchAuthor } from '../../store/api/authorUsersSlice';

import { useNavigate, useParams } from 'react-router-dom'
import { ROUTES } from '../../resources/routes-constants'
import { useColorMap } from '../../theme/colorMap'
import { ModerationCard } from '../moderation/moderation-card'
import { addNewPost, postPrerenderPending, updatePost } from '../../store/api/postsSlice'
import { fetchMyPostById } from '../../store/api/myPostsSlice'
import { initializeDraft, upsertDraftContent, upsertDraftTitle } from '../../store/actions/data'

export function PostWorkflow({ email }: { email: string }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { gatewayWsId, livePostMessageQueue, lastProcessedLivePostSeq, setLastProcessedLivePostSeq } = useWebSocket();
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [status, setStatus] = useState<ModerationStatus>('live')
  const [createStatus, setCreateStatus] = useState<CreateStatus>("idle");
  const [author, setAuthor] = useState(''); // from logged credentails
  const [workflowMode, setWorkflowMode] = useState<WorkflowMode>("create");

  const { surfaceBg, surfaceText } = useColorMap();
  const [resultScores, setResultScores] = useState<CategoryScore[] | null>(null)
  const [liveScores, setLiveScores] = useState<CategoryScore[]>([
    { category: "insult", score: 0 },
    { category: "threat", score: 0 },
    { category: "toxic", score: 0 },
    { category: "obscene", score: 0 },
  ])

  const [error, setError] = useState<string | null>(null)

  const postUserByAuthIdStatus = useAppSelector(state => state.postusers.status);
  const authUser = useAppSelector(state => selectIdByAuth(state, email));

  const draftId = useRef(uuidv4()).current;
  const moderationSeq = useRef(0);
  const lastQueueIndex = useRef(0);
  const lastModeratedLength = useRef(0);
  const moderationPending = useRef(false);
  const queuedValue = useRef<string | null>(null);
  const moderatedPostId = useRef<number>(0);

  // url params used
  const { postId } = useParams();
  console.log('Post ID', postId, draftId, workflowMode, status, createStatus);

  const post = useAppSelector(
    state =>
      postId
        ? selectPostById(
          state,
          Number(postId)
        )
        : undefined
  );
  const editPost = useAppSelector(
    (state) => {
      return state.data.postDraft;
    }
  );
  console.log('postDraft', editPost);

  useEffect(() => {
    if (!postId) {
      if (workflowMode === "create") {

        if (editPost.dirty &&
          editPost.mode === workflowMode &&
          editPost.postId === undefined) {

          setTitle(editPost.title);
          setContent(editPost.content);
          return
        }
        dispatch(
          initializeDraft({
            postId: undefined,
            mode: "create",
            content: "",
            title: ""
          })
        );

      }
      return;
    }

    if (!post) {
      dispatch(
        fetchMyPostById(
          Number(postId)
        )
      );

    }
  }, [postId, post, dispatch, editPost, workflowMode]);

  useEffect(() => {
    if (!post) {
      return;
    }

    const isCurrentUpdateDraft =
      editPost.dirty &&
      editPost.mode === "update" &&
      editPost.postId === post.id;

    if (isCurrentUpdateDraft) {
      return;
    }

    dispatch(
      initializeDraft({
        postId: post.id,
        mode: "update",
        content: post.status === "Rejected" &&
          post.draftContent
          ? post.draftContent
          : post.content,
        title: post.status === "Rejected" &&
          post.draftTitle
          ? post.draftTitle
          : post.title
      })
    );

  }, [post?.id, editPost, dispatch, post]);

  useEffect(() => {
    if (!post) {
      return; // work flow mode create and we have set editPost redux state
    }

    // work flow update
    const title = getEditableTitle(post, editPost);
    const content = getEditableContent(post, editPost);

    setTitle(title);
    setContent(content);
    setWorkflowMode("update");

    if (post.status !== 'Rejected') {
      return;
    }

    if (moderatedPostId.current === post.id)
      return;

    const moderateValue = `${title}\n${content}`;
    if (moderateValue.trim().length < 8)
      return;

    moderatedPostId.current = post.id;

    sendModerationRequest(moderateValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post, post?.id, editPost]);


  function debounce<A extends unknown[], R>(
    fn: (...args: A) => R,
    delay: number
  ) {
    let timer: ReturnType<typeof setTimeout> | null = null;

    return (...args: A) => {
      if (timer !== null) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  const sendModerationRequestRef = useRef(debounce(async (value: string) => {
    if (moderationPending.current) {
      queuedValue.current = value;
      return;
    }

    moderationPending.current = true;

    try {
      const seq = ++moderationSeq.current;
      const apiUrl = `${import.meta.env.VITE_LIVEPOSTS_URL}`;
      const reqInit = {
        body: JSON.stringify({
          id: draftId,
          wsId: gatewayWsId,
          seq,
          value
        }),
        method: "PUT"
      };
      await http<{ createPost: ModerateResult }>(`${apiUrl}/api/v1/liveposts/moderate`, reqInit);

    } catch (_err) {
      console.warn("Moderate Job not authenticated.");
      moderationPending.current = false;
    }
  }, 500));

  const sendModerationRequest = sendModerationRequestRef.current;

  useEffect(() => {
    for (let i = lastQueueIndex.current; i < livePostMessageQueue.length; ++i) {
      const { seq, msg } = livePostMessageQueue[i];

      if (seq <= lastProcessedLivePostSeq) {
        continue;
      }

      const labels = [
        "toxic",
        "severe_toxic",
        "obscene",
        "threat",
        "insult",
        "identity_hate"
      ] as const;

      if (msg.subject === "liveposts_moderate_Result") {

        const score = (category: ModerationCategory) => {
          const idx = labels.indexOf(category as typeof labels[number]);
          return Math.min(Math.round(msg.payload.probabilities[idx] * 100), 98)
        }

        if (msg.payload.id === draftId && msg.payload.purpose === "live") {
          moderationPending.current = false;
          const latest = queuedValue.current;

          queuedValue.current = null;

          if (latest && latest.trim().length >= 8) {
            sendModerationRequest(latest);
          }

          if (msg.payload.seq < moderationSeq.current) {
            continue;
          }

          const scores = [
            { category: "insult", score: score('insult') },
            { category: "threat", score: score('threat') },
            { category: "toxic", score: score('toxic') },
            { category: "obscene", score: score('obscene') }
          ] as CategoryScore[]

          setResultScores(null);
          setLiveScores(scores);

        }
      }
      setLastProcessedLivePostSeq(seq);
    }
    lastQueueIndex.current = livePostMessageQueue.length;

  }, [dispatch, navigate,
    title, content,
    sendModerationRequest,
    livePostMessageQueue,
    draftId,
    lastProcessedLivePostSeq,
    setLastProcessedLivePostSeq
  ]);

  const handleSubmit = async () => {
    if (gatewayWsId) {
      try {
        setError(null)
        setStatus('pending')
        setCreateStatus("creating");

        if (workflowMode === "create") {
          await dispatch(
            addNewPost({
              title,
              content,
              wsId: gatewayWsId
            })
          ).unwrap(); // promise ready to throw
        }
        else {
          if (postId)
            dispatch(postPrerenderPending({ id: Number(postId) }));
          await dispatch(
            updatePost({
              postId: Number(postId),
              title,
              content,
              wsId: gatewayWsId
            })
          ).unwrap();
        }
        // Success saved to Livepost Svc. 
        // Can do the clear in postSlice fulfilled status set dirty = true (means new initialization for edit values)
        navigate(`${ROUTES.LIVEPOSTS_ROUTE}/myposts`);

      } catch (err) {
        console.error('Failed to save the post: ', err);
      }
    }
  }

  const onTitleChange = (value: string) => {
    dispatch(upsertDraftTitle(value));
    setTitle(value);
  }

  const moderateLiveOnChangePost = (value: string, cursorPos: number) => {
    const previousModeratedLength = lastModeratedLength.current;
    const snippet = value[cursorPos - 1];
    dispatch(upsertDraftContent(value));
    setContent(value);

    const moderateValue = title + '\n' + value;

    if (moderateValue.trim().length < 8)
      return;

    if ([" ", ".", ",", "!", "?", "\n"].includes(snippet))
      return;

    if (Math.abs(moderateValue.length - previousModeratedLength) < 8)
      return;

    sendModerationRequest(moderateValue);
    lastModeratedLength.current = moderateValue.length;

    console.log('send moderation debounce! length value now:', lastModeratedLength.current, '\nModerate Value:', moderateValue);
  };

  const isPending = status === 'pending'
  const scores = resultScores ?? liveScores
  const isLiveHighRisk = !post && status === 'live' && getOverallRisk(liveScores) === 'high'

  // Fetch author PostUser record for logged in authuser
  useEffect(() => {
    if (postUserByAuthIdStatus === 'idle' && gatewayWsId) {
      dispatch(fetchAuthor({ wsId: gatewayWsId }));
    }
    if (postUserByAuthIdStatus === 'failed') {
      navigate(ROUTES.LIVEPOSTS_ROUTE);
    }
  }, [dispatch, navigate, postUserByAuthIdStatus, gatewayWsId]);

  // Create user if missing
  useEffect(() => {
    if (authUser.length) {
      setAuthor(authUser[0].name);
    }
  }, [authUser]);

  // Skeleton loader
  if (postUserByAuthIdStatus === 'idle' ||
    postUserByAuthIdStatus === 'loading' ||
    (postUserByAuthIdStatus === 'succeeded' && authUser.length === 0)) {
    return (
      <Container size="md" py="md">
        <Paper shadow="sm" radius="md" p="lg" bg={surfaceBg} c={surfaceText}>
          <Stack gap="xl">
            <Skeleton height={70} radius="sm" />
            <Skeleton height={70} radius="sm" />
            <Skeleton height={200} radius="sm" />
            <Skeleton height={60} radius="sm" />
            <ModerationCard status={'live'} scores={scores} />
          </Stack>
        </Paper>
      </Container>
    );
  }
  // of End Fetch author
  // //TODO add to redux data the edit title
  // dispatch(addDraftTitle());

  return (
    <Container size="xl" py="xs">
      <PostWorkflowHeader
        author={author}
        status={post?.status}
        title={workflowMode === "create"
          ? "Create Post"
          : "Update Post"}
        overallRisk={getOverallRisk(scores)} />

      <Paper shadow="sm" radius="md" p="lg">
        <Stack gap="xl">
          <PostForm
            title={title}
            content={content}
            isModerating={isPending}
            isSubmitBlocked={isLiveHighRisk}
            createStatus={createStatus}
            workflowMode={workflowMode}
            onTitleChange={onTitleChange}
            onContentChange={moderateLiveOnChangePost}
            onSubmit={handleSubmit}
          />
          {error && (
            <Alert color="red" variant="light" icon={<IconAlertCircle />} title="Moderation failed">
              {error}
            </Alert>
          )}
          <ModerationCard status={status} scores={scores} />

        </Stack>
      </Paper>
    </Container>
  )
}
