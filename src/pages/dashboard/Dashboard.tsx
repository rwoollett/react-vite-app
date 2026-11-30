import React, { useEffect, useState } from "react";
import { Paper, Text, Accordion, Group, NumberInput, Button } from "@mantine/core";
import { useColorMap } from "../../theme/colorMap";
import type { ClientCS, ActionByIp } from "../../types";
import ClientToken from "./ClientToken";
import NetworkList from "./NetworkList";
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

  const clientsByIp = data?.getClients.reduce((prev: ActionByIp, client) => {
    prev[client.ip] = { client, actions: [] };
    return prev;
  }, {}) ?? {};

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
      <NetworkList clientList={data.getClients} />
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
