import React, { useEffect, useState } from "react";
import { Paper, Text, Group, Stack, Badge, Tooltip } from "@mantine/core";
import { useColorMap } from "../../theme/colorMap";
import { useAppDispatch } from "../../store/reducers/store";
import { selectLastSeqForClient, selectNewActionsForClient, useAppSelector } from "../../store/reducers/store";
import type { ClientCS, ConnectedClient, DisconnectedClient, LastSeenClient } from "../../types";
import { updateLastSeq } from "../../store/api/cstokenClientIPSeqSlice";
import {
  IconClock,
  IconHeartbeat,
  IconActivity,
} from "@tabler/icons-react";
import { formatDistanceToNow, differenceInSeconds, format, parseISO } from "date-fns";

type ClientNodeProps = {
  client: ClientCS;
};


const ClientNode: React.FC<ClientNodeProps> = ({ client }) => {
  const dispatch = useAppDispatch();
  const [connected, setConnected] = useState<boolean>(client.connected);
  const [connectedAt, setConnectedAt] = useState<string>(client.connectedAt);
  const [lastSeenAt, setLastSeenAt] = useState<string>(client.lastSeenAt);
  const [lastSeenDistance, setLastSeenDistance] = useState<string>("N/A");
  const [disconnectedAt, setDisconnectedAt] = useState<string>(
    client.disconnectedAt || new Date().toISOString()
  );

  const lastSeq = useAppSelector(state =>
    selectLastSeqForClient(state, client.ip)
  );

  const newActions = useAppSelector((state) =>
    selectNewActionsForClient(state, client.ip, lastSeq)
  );

  const { surfaceBg, surfaceText } = useColorMap();

  const [now, setNow] = useState(Date.now());

  useEffect(() => {

    // if (!connected) return;

    const timer = setInterval(() => {
      if (connected)
        setNow(Date.now());
      if (lastSeenAt) {
        if (client.ip === '7010')
          console.log(client.ip, lastSeenAt, formatDistanceToNow(parseISO(lastSeenAt), {
            addSuffix: true,
            includeSeconds: true,
          }));
        setLastSeenDistance(formatDistanceToNow(parseISO(lastSeenAt), {
          addSuffix: true,
          includeSeconds: true,
        }));
      }
      // else { 
      //   setLastSeenDistance("N/A");
      //      }
    }, 1000);


    return () => clearInterval(timer);
  }, [connected, lastSeenAt]);

  const uptimeSeconds =
    connected && connectedAt
      ? Math.max(
        0,
        differenceInSeconds(now, parseISO(connectedAt))
      )
      : 0;

  const days = Math.floor(uptimeSeconds / 86400);
  const hours = Math.floor((uptimeSeconds % 86400) / 3600);
  const minutes = Math.floor((uptimeSeconds % 3600) / 60);
  const seconds = uptimeSeconds % 60;

  const uptimeFormatted =
    days > 0
      ? `${days}d ${hours}h ${minutes}m`
      : hours > 0
        ? `${hours}h ${minutes}m`
        : `${minutes}m ${seconds}s`;


  useEffect(() => {
    if (newActions.length === 0) return;

    let updatedSeq = lastSeq;

    for (const action of newActions) {
      if (action.subject === "cstoken_client_Connected") {
        const payload = action.payload as ConnectedClient;
        setConnectedAt(payload.connectedAt);
        setConnected(true);
      }

      if (action.subject === "cstoken_client_Disconnected") {
        const payload = action.payload as DisconnectedClient;
        setDisconnectedAt(payload.disconnectedAt);
        setLastSeenAt("");
        setConnected(false);
      }

      if (action.subject === "cstoken_client_LastSeen") {
        const payload = action.payload as LastSeenClient;
        setLastSeenAt(payload.lastSeenAt);
      }

      updatedSeq = action.seqNo;
    }

    dispatch(updateLastSeq({ clientIp: client.ip, seq: updatedSeq }));
  }, [newActions, dispatch, lastSeq, client]);

  return (
    <Paper shadow="sm" radius="md" p="md" bg={surfaceBg} c={surfaceText}>
      {/* Header */}
      <Group justify="space-between" mb="xs">
        <Text fw={600}>{client.name}</Text>

        <Badge
          color={connected ? "green" : "red"}
          variant="filled"
          radius="sm"
        >
          {connected ? "Connected" : "Disconnected"}
        </Badge>
      </Group>

      <Stack gap={8}>
        <Text size="sm">
          <Text span fw={300}>Node IP:</Text> {client.ip}
        </Text>

        {/* Connected / Disconnected At */}
        <Group gap={8}>
          <Badge
            leftSection={<IconClock size={12} />}
            variant="light"
            color={connected ? "green" : "red"}
            radius="sm"
          >
            {connected ? "Connected at" : "Disconnected at"}
          </Badge>

          <Text size="sm">
            {connectedAt && connected
              ? format(parseISO(connectedAt), "P p")
              : disconnectedAt
                ? format(parseISO(disconnectedAt), "P p")
                : "N/A"}
          </Text>
        </Group>

        {/* Last Seen */}
        <Group gap={8}>
          <Badge
            leftSection={<IconHeartbeat size={12} />}
            variant="light"
            color="teal"
            radius="sm"
          >
            Last seen
          </Badge>

          {lastSeenAt ? (
            <Tooltip
              label={format(parseISO(lastSeenAt), "PPpp")}
              withArrow
              position="top"
            >
              <Text size="sm" style={{ cursor: "help" }}>
                {lastSeenDistance}
              </Text>
            </Tooltip>
          ) : (
            <Text size="sm" c="dimmed">
              Never
            </Text>
          )}
        </Group>

        {/* Uptime */}
        <Group gap={8}>
          <Badge
            leftSection={<IconActivity size={12} />}
            variant="light"
            color="blue"
            radius="sm"
          >
            Uptime
          </Badge>

          <Text size="sm">
            {connected ? uptimeFormatted : "Offline"}
          </Text>
        </Group>
      </Stack>
    </Paper>
  );

  // return (
  //   <Paper shadow="sm" radius="md" p="md" bg={surfaceBg} c={surfaceText}>
  //     {/* Header */}
  //     <Group justify="space-between" mb="xs">
  //       <Text fw={600}>{client.name}</Text>

  //       <Badge
  //         color={connected ? "green" : "red"}
  //         variant="filled"
  //         radius="sm"
  //       >
  //         {connected ? "Connected" : "Disconnected"}
  //       </Badge>
  //     </Group>


  //     <Stack gap={6}>
  //       <Text size="sm">
  //         <Text span fw={300}>Node IP:</Text> {client.ip}
  //       </Text>

  //       <Group gap={8}>
  //         <Badge
  //           leftSection={<IconClock size={12} />}
  //           variant="light"
  //           color={connected ? "green" : "red"}
  //           radius="sm"
  //         >
  //           {connected ? "Connected at" : "Disconnected at"}
  //         </Badge>

  //         <Text size="sm">
  //           {connected
  //             ? format(parseISO(connectedAt), "P p")
  //             : format(parseISO(disconnectedAt), "P p")}
  //         </Text>
  //       </Group>
  //     </Stack>
  //   </Paper>
  // );
};

export default ClientNode;
