import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import {
  RuleTypeSelector,
  type JastipRuleType,
  type RuleTypeSelectorProps,
} from './RuleTypeSelector';

const meta: Meta<typeof RuleTypeSelector> = {
  title: 'Components/RuleTypeSelector',
  component: RuleTypeSelector,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Pemilih jenis aturan jastip berbentuk kartu radio. Mendukung navigasi keyboard panah, Enter, dan Space.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

type DemoProps = Omit<RuleTypeSelectorProps, 'value' | 'onChange'> & {
  initialValue?: JastipRuleType;
};

function RuleTypeSelectorDemo({ initialValue = 'PER_UNIT', ...rest }: DemoProps) {
  const [selected, setSelected] = useState<JastipRuleType>(initialValue);
  return <RuleTypeSelector {...rest} value={selected} onChange={setSelected} />;
}

export const Default: Story = {
  render: () => (
    <div className="max-w-2xl">
      <RuleTypeSelectorDemo />
    </div>
  ),
};

export const WithError: Story = {
  render: () => (
    <div className="max-w-2xl">
      <RuleTypeSelectorDemo
        initialValue="PER_MULTIPLE"
        error="Pilih jenis aturan jastip terlebih dahulu."
      />
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div className="max-w-2xl">
      <RuleTypeSelectorDemo initialValue="PER_ORDER" disabled />
    </div>
  ),
};
