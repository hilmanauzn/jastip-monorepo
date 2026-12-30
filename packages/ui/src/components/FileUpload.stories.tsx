import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { FileUpload } from './FileUpload';

const meta: Meta<typeof FileUpload> = {
  title: 'Components/FileUpload',
  component: FileUpload,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  args: {
    onFilesSelected: fn(),
    label: 'Unggah foto produk',
    helperText: 'Format JPG, PNG, atau WEBP. Maksimal 2 MB per file.',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    accept: 'image/*',
    maxSizeMB: 2,
  },
  render: (args) => (
    <div className="w-full max-w-md">
      <FileUpload {...args} />
    </div>
  ),
};

export const WithProgress: Story = {
  args: {
    progress: 65,
    helperText: 'Foto sedang diunggah, mohon tunggu sebentar.',
  },
  render: (args) => (
    <div className="w-full max-w-md">
      <FileUpload {...args} />
    </div>
  ),
};

export const WithError: Story = {
  args: {
    accept: 'image/*,.pdf',
    error: 'Ukuran file maksimal 2 MB',
  },
  render: (args) => (
    <div className="w-full max-w-md">
      <FileUpload {...args} />
    </div>
  ),
};
