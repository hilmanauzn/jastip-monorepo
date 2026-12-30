import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  StatusTransitionSelect,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from './StatusTransitionSelect';

const meta: Meta<typeof StatusTransitionSelect> = {
  title: 'Components/StatusTransitionSelect',
  component: StatusTransitionSelect,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Pemilih transisi status pesanan yang hanya menampilkan langkah berikutnya yang valid, dengan konfirmasi sebelum membatalkan pesanan.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-full max-w-xl">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

function StatusFlowDemo({
  initialStatus = 'DRAFT',
  disabled = false,
}: {
  initialStatus?: OrderStatus;
  disabled?: boolean;
}) {
  const [status, setStatus] = React.useState<OrderStatus>(initialStatus);
  return (
    <div className="w-full space-y-3">
      <StatusTransitionSelect
        value={status}
        onChange={setStatus}
        disabled={disabled}
        label="Status pesanan"
      />
      <p className="text-xs text-muted-foreground">
        Status sekarang: {ORDER_STATUS_LABELS[status]} ({status})
      </p>
    </div>
  );
}

export const DraftOrder: Story = {
  render: () => <StatusFlowDemo initialStatus="DRAFT" />,
};

export const ReadyForDelivery: Story = {
  render: () => <StatusFlowDemo initialStatus="READY" />,
};

export const FinishedStates: Story = {
  render: () => (
    <div className="w-full space-y-6">
      <StatusFlowDemo initialStatus="DELIVERED" />
      <StatusFlowDemo initialStatus="CANCELLED" />
    </div>
  ),
};
