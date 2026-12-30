import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { PrinterTest } from './PrinterTest';

const meta: Meta<typeof PrinterTest> = {
  title: 'Components/PrinterTest',
  component: PrinterTest,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  args: {
    shopName: 'Toko Makmur',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    onTest: fn(),
  },
};

export const SlowPrinter: Story = {
  args: {
    onTest: async () => {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 1500);
      });
    },
  },
};

export const FailedTest: Story = {
  args: {
    onTest: async () => {
      throw new Error('Printer tidak terhubung');
    },
  },
};
