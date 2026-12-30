import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { TagsInput, type TagsInputProps } from './TagsInput';

const meta: Meta<typeof TagsInput> = {
  title: 'Components/TagsInput',
  component: TagsInput,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Input multi-tag berbentuk pill. Tambah tag dengan Enter atau koma, hapus dengan tombol x atau Backspace saat input kosong.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

type DemoProps = Omit<TagsInputProps, 'value' | 'onChange'> & {
  initialTags?: string[];
};

function TagsInputDemo({ initialTags = [], ...rest }: DemoProps) {
  const [tags, setTags] = React.useState<string[]>(initialTags);

  return (
    <div className="w-[380px] max-w-full">
      <TagsInput {...rest} value={tags} onChange={setTags} />
    </div>
  );
}

export const Default: Story = {
  render: () => (
    <TagsInputDemo
      label="Tag produk"
      placeholder="Contoh: Pedas, Kombo"
      helperText="Tekan Enter atau koma untuk menambah tag."
    />
  ),
};

export const WithSuggestions: Story = {
  render: () => (
    <TagsInputDemo
      label="Tag produk"
      initialTags={['Pedas']}
      suggestions={['Tanpa gula', 'Kombo hemat', 'Porsi besar']}
      helperText="Klik saran untuk menambahkan, atau ketik tag sendiri."
    />
  ),
};

export const WithLimitsAndValidation: Story = {
  render: () => (
    <TagsInputDemo
      label="Tag produk"
      initialTags={['Pedas', 'Manis']}
      maxTags={5}
      validate={(tag) => (tag.length > 12 ? 'Tag maksimal 12 karakter' : undefined)}
      helperText="Maksimal 5 tag, masing-masing 12 karakter."
    />
  ),
};
