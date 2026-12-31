import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import {
  PeriodSelector,
  type PeriodOption,
  type PeriodSelectorProps,
} from './PeriodSelector';

const meta: Meta<typeof PeriodSelector> = {
  title: 'Components/PeriodSelector',
  component: PeriodSelector,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Segmented pill control untuk memilih satu periode. Mendukung navigasi keyboard panah, Home, dan End dengan pola roving tabindex.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const periodOptions: PeriodOption[] = [
  { value: 'harian', label: 'Harian' },
  { value: 'mingguan', label: 'Mingguan' },
  { value: 'bulanan', label: 'Bulanan' },
  { value: 'tahunan', label: 'Tahunan' },
];

const periodOptionsWithDescription: PeriodOption[] = [
  { value: '7d', label: '7 hari', description: 'Ringkasan seminggu' },
  { value: '30d', label: '30 hari', description: 'Ringkasan sebulan' },
  { value: '90d', label: '90 hari', description: 'Ringkasan triwulan' },
];

const manyPeriodOptions: PeriodOption[] = [
  { value: 'jan', label: 'Januari' },
  { value: 'feb', label: 'Februari' },
  { value: 'mar', label: 'Maret' },
  { value: 'apr', label: 'April' },
  { value: 'mei', label: 'Mei' },
  { value: 'jun', label: 'Juni' },
  { value: 'jul', label: 'Juli' },
  { value: 'agu', label: 'Agustus' },
];

type DemoProps = Omit<PeriodSelectorProps, 'value' | 'onChange'> & {
  initialValue: string;
};

function PeriodSelectorDemo({ initialValue, ...rest }: DemoProps) {
  const [value, setValue] = React.useState(initialValue);

  return (
    <div className="w-[480px] max-w-full">
      <PeriodSelector {...rest} value={value} onChange={setValue} />
      <p className="mt-2 text-sm text-muted-foreground">
        Periode aktif:{' '}
        <span className="font-medium text-foreground">{value}</span>
      </p>
    </div>
  );
}

export const Default: Story = {
  render: () => (
    <PeriodSelectorDemo
      label="Periode laporan"
      options={periodOptions}
      initialValue="mingguan"
    />
  ),
};

export const WithDescriptions: Story = {
  render: () => (
    <PeriodSelectorDemo
      label="Rentang laporan"
      options={periodOptionsWithDescription}
      initialValue="30d"
    />
  ),
};

export const SmallScrollable: Story = {
  render: () => (
    <div className="w-[360px] max-w-full">
      <PeriodSelectorDemo
        label="Bulan laporan"
        options={manyPeriodOptions}
        initialValue="mei"
        size="sm"
      />
    </div>
  ),
};
