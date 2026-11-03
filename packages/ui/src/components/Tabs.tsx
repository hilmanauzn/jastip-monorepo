'use client';

import * as React from 'react';
import { cn } from '../utils/cn';
import {
  TabsRoot,
  TabsList as TabsListPrimitive,
  TabsTrigger as TabsTriggerPrimitive,
  TabsContent as TabsContentPrimitive,
} from './ui/tabs';

interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
  orientation?: 'horizontal' | 'vertical';
}

interface TabsListProps {
  className?: string;
  children?: React.ReactNode;
}

interface TabsTriggerProps {
  value: string;
  className?: string;
  disabled?: boolean;
  children?: React.ReactNode;
}

interface TabsContentProps {
  value: string;
  className?: string;
  children: React.ReactNode;
}

export function Tabs({ value, onValueChange, children, className, orientation = 'horizontal' }: TabsProps) {
  return (
    <TabsRoot value={value} onValueChange={onValueChange} orientation={orientation} className={cn(className)}>
      {children}
    </TabsRoot>
  );
}

export function TabsList({ className, children }: TabsListProps) {
  return (
    <TabsListPrimitive
      className={cn(className)}
    >
      {children}
    </TabsListPrimitive>
  );
}

export function TabsTrigger({ value, className, disabled, children }: TabsTriggerProps) {
  return (
    <TabsTriggerPrimitive value={value} disabled={disabled} className={cn(className)}>
      {children}
    </TabsTriggerPrimitive>
  );
}

export function TabsContent({ value, className, children }: TabsContentProps) {
  return (
    <TabsContentPrimitive value={value} className={cn(className)}>
      {children}
    </TabsContentPrimitive>
  );
}
