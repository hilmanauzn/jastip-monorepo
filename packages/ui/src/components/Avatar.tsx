'use client';

import * as React from 'react';
import { cn } from '../utils/cn';
import { AvatarRoot, AvatarImage, AvatarFallback } from './ui/avatar';

interface AvatarProps {
  src?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  fallback?: React.ReactNode;
}

const sizeMap = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
};

export function Avatar({ src, alt, size = 'md', className, fallback }: AvatarProps) {
  return (
    <AvatarRoot
      className={cn('border border-border bg-muted', sizeMap[size], className)}
    >
      {src ? <AvatarImage src={src} alt={alt || 'User'} /> : null}
      <AvatarFallback className={sizeMap[size]}>
        {fallback || (alt ? alt.charAt(0).toUpperCase() : '?')}
      </AvatarFallback>
    </AvatarRoot>
  );
}

interface AvatarGroupProps {
  avatars: (string | React.ReactNode)[];
  maxVisible?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function AvatarGroup({ avatars, maxVisible = 4, size = 'md', className }: AvatarGroupProps) {
  const hiddenCount = avatars.length - maxVisible;

  return (
    <div className={cn('flex items-center', className)}>
      {avatars.slice(0, maxVisible).map((avatar, i) => (
        <div key={i} className="-ml-2 relative z-10 first:ml-0">
          <Avatar src={typeof avatar === 'string' ? avatar : undefined} size={size} />
        </div>
      ))}
      {hiddenCount > 0 && (
        <div className="-ml-2 relative z-10">
          <div
            className={cn(
              'flex items-center justify-center rounded-full border border-border bg-muted text-xs font-medium text-muted-foreground',
              sizeMap[size]
            )}
          >
            +{hiddenCount}
          </div>
        </div>
      )}
    </div>
  );
}
