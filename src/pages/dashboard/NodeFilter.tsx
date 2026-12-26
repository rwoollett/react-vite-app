import {
  Popover,
  Button,
  Stack,
  Select,
  NumberInput,
  Group,
  SegmentedControl,
  Divider,
} from "@mantine/core";

import { IconFilter } from "@tabler/icons-react";
import type { ConnectionFilter, NodeFilters, NodeSort, SortDirection } from "../../types";

interface NodeFilterProps {
  filters: NodeFilters;
  onChange: (filters: NodeFilters) => void;
  onReset: () => void;
}

function NodeFilter({
  filters,
  onChange,
  onReset,
}: NodeFilterProps) {
  return (
    <Popover width={300} position="bottom-end" withArrow shadow="md">
      <Popover.Target>
        <Button
          variant="light"
          leftSection={<IconFilter size={16} />}
        >
          Filter
        </Button>
      </Popover.Target>

      <Popover.Dropdown>
        <Stack gap="md">
          <Select
            label="Connection status"
            value={filters.status}
            allowDeselect={false}
            data={[
              { value: "all", label: "All nodes" },
              { value: "connected", label: "Connected" },
              { value: "disconnected", label: "Disconnected" },
            ]}
            onChange={(value) => {
              if (!value) return;

              onChange({
                ...filters,
                status: value as ConnectionFilter,
              });
            }}
          />

          <Select
            label="Sort by"
            value={filters.sortBy}
            allowDeselect={false}
            data={[
              { value: "port", label: "Port number" },
              { value: "connectedAt", label: "Connected date" },
              { value: "lastSeenAt", label: "Last seen" },
            ]}
            onChange={(value) => {
              if (!value) return;

              onChange({
                ...filters,
                sortBy: value as NodeSort,
              });
            }}
          />

          <SegmentedControl
            fullWidth
            value={filters.direction}
            onChange={(value) =>
              onChange({
                ...filters,
                direction: value as SortDirection,
              })
            }
            data={[
              { value: "asc", label: "Ascending" },
              { value: "desc", label: "Descending" },
            ]}
          />

          <Divider />

          <Group grow>
            <NumberInput
              label="Port from"
              min={0}
              max={65535}
              value={filters.portFrom}
              onChange={(value) =>
                onChange({
                  ...filters,
                  portFrom: Number(value),
                })
              }
            />

            <NumberInput
              label="Port to"
              min={0}
              max={65535}
              value={filters.portTo}
              onChange={(value) =>
                onChange({
                  ...filters,
                  portTo: Number(value),
                })
              }
            />
          </Group>

          <Button variant="subtle" onClick={onReset}>
            Reset filters
          </Button>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}

export default NodeFilter;