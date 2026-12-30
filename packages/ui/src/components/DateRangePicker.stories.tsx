import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import {
  DateRangePicker,
  type DateRange,
  type DateRangePickerProps,
} from './DateRangePicker';

const meta: Meta<typeof DateRangePicker> = {
  title: 'Components/DateRangePicker',
  component: DateRangePicker,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Pemilih rentang tanggal dengan preset pill (7, 30, 90 hari) dan dua input tanggal native. Rentang preset berakhir hari ini menurut waktu lokal.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function rangeForDays(days: number): DateRange {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  start.setDate(start.getDate() - (days - 1));
  return { start: formatLocalDate(start), end: formatLocalDate(end) };
}

type DemoProps = Omit<DateRangePickerProps, 'value' | 'onChange'> & {
  initialRange: DateRange;
};

function DateRangePickerDemo({ initialRange, ...rest }: DemoProps) {
  const [range, setRange] = React.useState<DateRange>(initialRange);

  return (
    <div className="w-[520px] max-w-full">
      <DateRangePicker {...rest} value={range} onChange={setRange} />
    </div>
  );
}

export const Default: Story = {
  render: () => (
    <DateRangePickerDemo
      label="Periode laporan"
      initialRange={rangeForDays(7)}
      helperText="Pilih preset atau atur tanggal sendiri."
    />
  ),
};

export const CustomPresets: Story = {
  render: () => (
    <DateRangePickerDemo
      label="Periode laporan"
      initialRange={rangeForDays(14)}
      presets={[
        { label: '14 hari', days: 14 },
        { label: '60 hari', days: 60 },
      ]}
      helperText="Preset bisa disesuaikan dengan kebutuhan laporan."
    />
  ),
};

export const InvalidRange: Story = {
  render: () => (
    <DateRangePickerDemo
      label="Periode laporan"
      initialRange={{ start: '2026-12-20', end: '2026-12-10' }}
      helperText="Pilih preset atau atur tanggal sendiri."
    />
  ),
};
