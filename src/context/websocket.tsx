import React, { createContext, useEffect, useRef, useState } from "react";
import websocketClient, { type WebSocketClient } from "../client/wsock";
import type {
  WSTTTMessage,
  WSLivePostMessage,
  GatewayMessage,
  AcquireCS,
  ProcSvc,
  RequestCS,
  ConnectedClient,
  DisconnectedClient,
  WSCSTokenMessage,
  LastSeenClient
} from "../types";
import { useAppDispatch } from "../store/reducers/store";
import { actionReceived, truncateClient } from '../store/api/cstokenSlice';
import type { WSUserConnectMessage } from "../types/wsuser";
import { baseAuthUrl } from "../utility/functions";
import { http } from "../utility/fetchData";
import { fetchPosts, postPrerenderCompleted, postStatusUpdated } from "../store/api/postsSlice";
import { refetchAuthor } from "../store/api/authorUsersSlice";

type WebSocketContextType = {
  wsRefGateway: React.RefObject<WebSocketClient | null>;
  gatewayWsId: string | null;
  setGatewayWsId: React.Dispatch<React.SetStateAction<string | null>>;
  tttMessageQueue: { seq: number, msg: WSTTTMessage }[];
  livePostMessageQueue: { seq: number, msg: WSLivePostMessage }[];
  lastProcessedCSSeq: number;
  setLastProcessedCSSeq: React.Dispatch<React.SetStateAction<number>>;
  lastProcessedLivePostSeq: number;
  setLastProcessedLivePostSeq: React.Dispatch<React.SetStateAction<number>>;
  lastProcessedTTTSeq: number;
  setLastProcessedTTTSeq: React.Dispatch<React.SetStateAction<number>>;
};

const MSG_QUEUE_MAX = 150;
const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch();

  const wsRefGateway = useRef<WebSocketClient | null>(null);
  const [tttMessageQueue, setTTTMessageQueue] = useState<{ seq: number, msg: WSTTTMessage }[]>([]);
  const [livePostMessageQueue, setLivePostMessageQueue] = useState<{ seq: number, msg: WSLivePostMessage }[]>([]);
  const [, setTTTSeq] = useState(0);
  const [, setLivePostSeq] = useState(0);
  const [lastProcessedCSSeq, setLastProcessedCSSeq] = useState(0);
  const [lastProcessedTTTSeq, setLastProcessedTTTSeq] = useState(0);
  const [lastProcessedLivePostSeq, setLastProcessedLivePostSeq] = useState(0);
  const [gatewayWsId, setGatewayWsId] = useState<string | null>(null);

  // console.log(
  //   "Gateway WS state:",
  //   wsRefGateway.current?.client.readyState
  // );

  useEffect(() => {

    const handleWSUserConnect = async (msg: WSUserConnectMessage) => {
      setGatewayWsId(msg.payload.wsId);

      try {
        const reqInit = {
          method: "GET"
        };
        const getTokenResult = await http<{ currentUser: { accessToken: string } }>(`${baseAuthUrl()}/api/v1/users/currentuser`, reqInit);

        // Step 3 — send WS authentication message to Gateway
        if (getTokenResult.currentUser.accessToken) {
          wsRefGateway.current?.send({
            subject: "ws_auth_Token",
            payload: {
              token: getTokenResult.currentUser.accessToken,
              wsId: msg.payload.wsId,
            }
          });
        }
      } catch (_err) {
        //const error = err as Error;
        //console.warn("WS user connected but not authenticated.", error.message ? error.message : "");
      }
    };

    const handleAcquireCS = (msg: { subject: "cstoken_token_Acquire"; payload: AcquireCS }) => {
      const { seqNo, acquiredAt, ip } = msg.payload;

      dispatch(actionReceived({
        id: `${ip}_${seqNo}`,
        clientIp: ip,
        seqNo,
        timestamp: acquiredAt,
        subject: msg.subject,
        payload: msg.payload
      }));

      dispatch(truncateClient(ip));
    };

    const handleProcSvc = (msg: { subject: "cstoken_process_Service"; payload: ProcSvc }) => {
      const { seqNo, processedAt, ip } = msg.payload;
      dispatch(actionReceived({
        id: `${ip}_${seqNo}`,
        clientIp: ip,
        seqNo,
        timestamp: processedAt,
        subject: msg.subject,
        payload: msg.payload
      }));

      dispatch(truncateClient(ip));
    };

    const handleRequestCS = (msg: { subject: "cstoken_token_Request"; payload: RequestCS }) => {
      const { seqNo, requestedAt, sourceIp } = msg.payload;

      dispatch(actionReceived({
        id: `${sourceIp}_${seqNo}`,
        clientIp: sourceIp,
        seqNo,
        timestamp: requestedAt,
        subject: msg.subject,
        payload: msg.payload
      }));

      dispatch(truncateClient(sourceIp));
    };

    const handleConnected = (msg: { subject: "cstoken_client_Connected"; payload: ConnectedClient }) => {
      const { seqNo, connectedAt, sourceIp } = msg.payload;

      dispatch(actionReceived({
        id: `${sourceIp}_${seqNo}`,
        clientIp: sourceIp,
        seqNo,
        timestamp: connectedAt,
        subject: msg.subject,
        payload: msg.payload
      }));

      dispatch(truncateClient(sourceIp));
    };

    const handleDisconnected = (msg: { subject: "cstoken_client_Disconnected"; payload: DisconnectedClient }) => {
      const { seqNo, disconnectedAt, sourceIp } = msg.payload;

      dispatch(actionReceived({
        id: `${sourceIp}_${seqNo}`,
        clientIp: sourceIp,
        seqNo,
        timestamp: disconnectedAt,
        subject: msg.subject,
        payload: msg.payload
      }));

      dispatch(truncateClient(sourceIp));
    };

    const handleLastSeen = (msg: { subject: "cstoken_client_LastSeen"; payload: LastSeenClient }) => {
      const { seqNo, lastSeenAt, sourceIp } = msg.payload;

      dispatch(actionReceived({
        id: `${sourceIp}_${seqNo}`,
        clientIp: sourceIp,
        seqNo,
        timestamp: lastSeenAt,
        subject: msg.subject,
        payload: msg.payload
      }));

      dispatch(truncateClient(sourceIp));
    };

    const handleTTT = (msg: WSTTTMessage) => {
      setTTTSeq(prev => {
        const next = prev + 1;
        setTTTMessageQueue(q =>
          [...q, { seq: next, msg }].slice(-MSG_QUEUE_MAX)
        );
        return next;
      });
    };

    const handleLivePostModerate = (msg: WSLivePostMessage) => {
      setLivePostSeq(prev => {
        const next = prev + 1;
        setLivePostMessageQueue(q =>
          [...q, { seq: next, msg }].slice(-MSG_QUEUE_MAX)
        );
        return next;
      });
    };

    function isCSTokenMessage(msg: GatewayMessage): msg is WSCSTokenMessage {
      return msg.subject.startsWith("cstoken_");
    }

    function isTTTMessage(msg: GatewayMessage): msg is WSTTTMessage {
      return msg.subject.startsWith("ttt_");
    }

    function isLivePostsMessage(msg: GatewayMessage): msg is WSLivePostMessage {
      return msg.subject.startsWith("liveposts_");
    }

    const handleGatewayMessage = (msg: GatewayMessage) => {
      // WSUserConnectEvent
      if (msg.subject === "ws_user_Connected") {
        handleWSUserConnect(msg);
        return;
      }

      // CSToken
      if (isCSTokenMessage(msg)) {
        switch (msg.subject) {
          case "cstoken_client_Connected":
            handleConnected(msg);
            return;

          case "cstoken_client_Disconnected":
            handleDisconnected(msg);
            return;

          case "cstoken_client_LastSeen":
            handleLastSeen(msg);
            return;

          case "cstoken_token_Acquire":
            handleAcquireCS(msg);
            return;

          case "cstoken_token_Request":
            handleRequestCS(msg);
            return;

          case "cstoken_process_Service":
            handleProcSvc(msg);
            return;
        }
      }

      // TTT
      if (isTTTMessage(msg)) {
        switch (msg.subject) {
          case "ttt_game_Update":
            handleTTT(msg);
            return;
          case "ttt_game_Create":
            handleTTT(msg);
            return;
        }
      }

      if (isLivePostsMessage(msg)) {
        switch (msg.subject) {
          case "liveposts_post_Stage":
            dispatch(fetchPosts());
            dispatch(postPrerenderCompleted(msg.payload));
            return;
          case "liveposts_post_StatusChanged":
            handleLivePostModerate(msg); // do need to use event on post workflow
            dispatch(postStatusUpdated(msg.payload));
            return;
          case "liveposts_user_Created":
            dispatch(refetchAuthor());
            return;
          case "liveposts_moderate_Result":
            handleLivePostModerate(msg);
            return;
        }
      }
      console.warn("Unknown subject in msg:", msg);
    };


    const connectWebSocket = () => {
      wsRefGateway.current = websocketClient<GatewayMessage>(
        {
          queryParams: { type: "all" },
          service: "NetWSGateway",
          onMessage: handleGatewayMessage,
          onDisconnect: () => { },
        },
        (client) => { wsRefGateway.current = client; }
      );
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted)
        return;

      console.log("Reconnect WS after BFCache restore");

      wsRefGateway.current?.close();
      connectWebSocket();
    };

    window.addEventListener("pageshow", handlePageShow);

    connectWebSocket();

    return () => {
      window.removeEventListener(
        "pageshow",
        handlePageShow
      );
      wsRefGateway.current?.close();

    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <WebSocketContext.Provider value={{
      wsRefGateway,
      gatewayWsId,
      setGatewayWsId,
      lastProcessedCSSeq,
      setLastProcessedCSSeq,
      tttMessageQueue,
      lastProcessedTTTSeq,
      setLastProcessedTTTSeq,
      livePostMessageQueue,
      lastProcessedLivePostSeq,
      setLastProcessedLivePostSeq
    }}>
      {children}
    </WebSocketContext.Provider>
  );
};

export default WebSocketContext;

