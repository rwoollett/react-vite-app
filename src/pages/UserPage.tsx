import React, { useEffect, useRef, useState, type FormEvent } from 'react';
import { Box, Button, Paper, Group, Badge, Stack } from '@mantine/core';
import Dashboard from './dashboard/Dashboard';
import useSignedInAuthorize from '../hooks/use-signedin-authenticate';
import { useRefreshTokenMutation } from '../store/api/authenticatedUsersApi';
import { selectAllTokenActions, useAppSelector } from '../store/reducers/store';
import { useWebSocket } from '../hooks/use-websocket-context';
import { useColorMap } from '../theme/colorMap';

const UserPage: React.FC = () => {
  const { isLoggedIn, expiry } = useSignedInAuthorize();
  const { wsRefGateway: wsRef } = useWebSocket();
  const [connected, setConnected] = useState(wsRef.current?.client !== undefined);
  const [received, setReceived] = useState<string[]>([]);
  const [refreshToken] = useRefreshTokenMutation();
  const lastProcessedSeq = useRef(0);

  const allActions = useAppSelector(state => selectAllTokenActions(state));
  const contents = useAppSelector(state => state.data.contents);

  const { surfaceBg, surfaceText } = useColorMap();

  useEffect(() => {
    if (allActions.length === 0) return;

    for (const action of allActions) {
      if (action.seqNo > lastProcessedSeq.current) {
        setConnected(true);
        setReceived(prev => [...prev, String(action.seqNo)]);
        lastProcessedSeq.current = action.seqNo;
      }
    }
  }, [allActions]);

  const onHandleGreet = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await refreshToken().unwrap();
  };

  return (
    <Box bg={surfaceBg} c={surfaceText} p="lg">

      {/* Header Section */}
      {isLoggedIn && (
        <Paper
          shadow="sm"
          radius="sm"
          p="xs"
          mb="xs"
          bg={surfaceBg}
          c={surfaceText}
        >
          <Group justify="space-between" align="center">
            <Stack gap="md" align="flex-start">
              {`Hello ${contents} `}
              <form onSubmit={onHandleGreet}>
                [<Button variant="subtle"
                  color="gray"
                  size="sm"
                  p={2}
                  type="submit">
                  {expiry && new Date(expiry * 1000).toLocaleString()}
                </Button>]
              </form>
            </Stack>

            <Stack gap="md" align="flex-end">
              <Badge color={connected ? "green" : "red"} variant="filled">
                {connected ? "Connected" : "Disconnected"}
              </Badge>
              <Badge color={received.length > 0 ? "yellow" : "blue"} variant="filled">
                {received.length > 0
                  ? `Received ${received.length} token actions`
                  : "No new token actions"}
              </Badge>
            </Stack>
          </Group>
        </Paper>
      )}

      {/* Body Section */}
      <Paper
        shadow="sm"
        radius="md"
        p="lg"
        bg={surfaceBg}
        c={surfaceText}
      >
        {/* <Box mt="lg"> */}
        <Dashboard />
        {/* </Box> */}
      </Paper>

    </Box>
  );
};

export default UserPage;
