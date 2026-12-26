import React from "react";
import { SimpleGrid } from "@mantine/core";
import { useColorMap } from "../../theme/colorMap";
import type { ClientCS } from "../../types";
import ClientNode from "./ClientNode";

type NetworkListProps = {
  clientList: ClientCS[];
};

const NetworkList: React.FC<NetworkListProps> = ({ clientList }) => {
  const { networkGridBackground, surfaceText } = useColorMap();

  return (
    <SimpleGrid
      cols={{ base: 1, sm: 2, md: 3, lg: 4 }}
      spacing="xs"
      p="xs"
      c={surfaceText}
      bd="1px solid var(--mantine-color-default-border)"
      style={{
        borderRadius: "var(--mantine-radius-md)",
        background: networkGridBackground,
        backgroundSize: 'cover',
        backgroundPosition: 'left center',   // crop from left side
        overflow: 'hidden',
      }}
    >
      {clientList.map((client) => (
        <ClientNode key={`${client.host}_${client.ip}`} client={client} />
      ))}
    </SimpleGrid>
  );
};

export default NetworkList;
