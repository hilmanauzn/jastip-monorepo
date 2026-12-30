import type { Meta, StoryObj } from '@storybook/react';
import { useState, type ComponentProps } from 'react';
import { PasswordInput } from './PasswordInput';

const meta: Meta<typeof PasswordInput> = {
  title: 'Components/PasswordInput',
  component: PasswordInput,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  args: {
    label: 'Kata sandi',
    placeholder: 'Masukkan kata sandi',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

function ControlledDemo(props: ComponentProps<typeof PasswordInput>) {
  const [value, setValue] = useState(
    typeof props.defaultValue === 'string' ? props.defaultValue : ''
  );

  return (
    <div className="w-full max-w-sm">
      <PasswordInput
        {...props}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </div>
  );
}

export const Default: Story = {
  args: {
    defaultValue: 'rahasia',
    helperText: 'Gunakan kombinasi huruf, angka, dan simbol agar akun lebih aman.',
  },
  render: (args) => <ControlledDemo {...args} />,
};

export const StrongPassword: Story = {
  args: {
    defaultValue: 'Jastip2026!',
    helperText: 'Password kuat, akun kamu sudah aman.',
  },
  render: (args) => <ControlledDemo {...args} />,
};

export const WithError: Story = {
  args: {
    defaultValue: 'abc',
    error: 'Kata sandi belum memenuhi syarat',
    helperText: 'Minimal 6 karakter dengan huruf besar, kecil, angka, dan simbol.',
  },
  render: (args) => <ControlledDemo {...args} />,
};
