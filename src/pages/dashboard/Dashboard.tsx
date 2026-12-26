import React, { useEffect, useMemo, useState } from "react";
import { Paper, Text, Accordion, Group, NumberInput, Button } from "@mantine/core";
import { useColorMap } from "../../theme/colorMap";
import type { ClientCS, ActionByIp, NodeFilters } from "../../types";
import ClientToken from "./ClientToken";
import NetworkList from "./NetworkList";
import NodeFilter from "./NodeFilter";
import { IconActivity, IconServer } from "@tabler/icons-react";

const Dashboard: React.FC = () => {
  const [range, setRange] = useState({
    from: 7000,
    to: 7250,
  });
  const [fromInput, setFromInput] = useState(7000);
  const [toInput, setToInput] = useState(7250);

  const applyRange = () => {
    setRange({
      from: fromInput,
      to: toInput,
    });
  };

  const { surfaceBg, surfaceText } = useColorMap();

  const [data, setData] = useState<{ getClients: ClientCS[] } | null>(null);
  const [loading, setLoading] = useState(true);

  const defaultFilters: NodeFilters = {
    status: "all",
    sortBy: "port",
    direction: "asc",
    portFrom: 7000,
    portTo: 7250,
  };

  const [filters, setFilters] = useState<NodeFilters>(defaultFilters);

  const clientsByIp = data?.getClients.reduce((prev: ActionByIp, client) => {
    prev[client.ip] = { client, actions: [] };
    return prev;
  }, {}) ?? {};

  const filteredClients = useMemo(() => {
    if (!data?.getClients)
      return []

    const result = data?.getClients.filter((client) => {
      const port = Number(client.ip);

      if (!Number.isInteger(port)) return false;

      if (port < filters.portFrom || port > filters.portTo) {
        return false;
      }

      if (filters.status === "connected" && !client.connected) {
        return false;
      }

      if (filters.status === "disconnected" && client.connected) {
        return false;
      }

      return true;
    });

    const timestamp = (value?: string | null) =>
      value ? new Date(value).getTime() || 0 : 0;

    result.sort((a, b) => {
      let comparison = 0;

      switch (filters.sortBy) {
        case "port":
          comparison = Number(a.ip) - Number(b.ip);
          break;

        case "connectedAt":
          comparison =
            timestamp(a.connectedAt) - timestamp(b.connectedAt);
          break;

        case "lastSeenAt":
          comparison =
            timestamp(a.lastSeenAt) - timestamp(b.lastSeenAt);
          break;
      }

      return filters.direction === "asc"
        ? comparison
        : -comparison;
    });

    return result;
  }, [data?.getClients, filters]);

  useEffect(() => {
    setLoading(true);

    fetch(
      `${import.meta.env.VITE_CSTOKEN_SERVER_URL}/api/v1/cstoken/clients/range/${range.from}/${range.to}`,
      { credentials: "include" }
    )
      .then((res) => res.json())
      .then((json) => {
        if (!json || !Array.isArray(json.getClients)) {
          throw new Error("Invalid response format");
        }

        const sortedClients = [...json.getClients].sort((a, b) =>
          a.ip.localeCompare(b.ip)
        );

        setData({ getClients: sortedClients });
        setLoading(false);
      })
      .catch(() => {
        setData(null);
        setLoading(false);
      });
  }, [range.from, range.to]);

  let networkContent = null;
  let clientContent = null;

  if (loading) {
    networkContent = (
      <Paper p="md" bg={surfaceBg} c={surfaceText}>
        <Text>Loading network nodes…</Text>
      </Paper>
    );

    clientContent = (
      <Paper p="md" bg={surfaceBg} c={surfaceText}>
        <Text>Loading client tokens…</Text>
      </Paper>
    );
  } else if (data) {
    networkContent = (
      <NetworkList clientList={filteredClients} />
    );

    clientContent = (
      <ClientToken clientsByIp={clientsByIp} />
    );
  } else {
    networkContent = (
      <Paper p="md" bg={surfaceBg} c={surfaceText}>
        <Text>No network clients found.</Text>
      </Paper>
    );

    clientContent = (
      <Paper p="md" bg={surfaceBg} c={surfaceText}>
        <Text>No network clients found.</Text>
      </Paper>
    );
  }

  return (
    <>
      <Paper withBorder p="md">
        <Group justify="space-between">
          <Text fw={600}>Network Dashboard</Text>
          <Group>
            <Text fw={600} size="sm">Range:</Text>
            <NumberInput w={100} fw={600} value={fromInput} onChange={(value) => setFromInput(Number(value))} />
            <Text fw={600} size="md">→</Text>
            <NumberInput w={100} fw={600} value={toInput} onChange={(value) => setToInput(Number(value))} />
            <Button size="xs" onClick={applyRange}>
              Refresh
            </Button>
            <NodeFilter filters={filters} onChange={setFilters} onReset={() => setFilters(defaultFilters)}/>
          </Group>
        </Group>
      </Paper>

      <Accordion multiple defaultValue={["network"]}>
        <Accordion.Item value="network">
          <Accordion.Control icon={<IconServer size={16} />}>
            <Text size="md" fw={600}>
              Network Nodes ({data?.getClients.length ?? 0})
            </Text>
          </Accordion.Control>

          <Accordion.Panel>
            {networkContent}
          </Accordion.Panel>
        </Accordion.Item>

        <Accordion.Item value="activity">
          <Accordion.Control icon={<IconActivity size={16} />}>
            <Text size="md" fw={600}>
              Client Token Activity ({Object.keys(clientsByIp).length})
            </Text>
          </Accordion.Control>

          <Accordion.Panel>
            {clientContent}
          </Accordion.Panel>
        </Accordion.Item>

      </Accordion>
    </>
  );
};

export default Dashboard;
