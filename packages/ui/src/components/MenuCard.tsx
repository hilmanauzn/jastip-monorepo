'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../utils/cn';
import { Badge } from './Badge';
import { Button } from './Button';
import { Plus } from 'lucide-react';

export interface MenuCardProps {
  name: string;
  description?: string;
  price: number;
  category?: string;
  jastipFee?: number;
  image?: string;
  imageFallback?: React.ReactNode;
  onAdd?: () => void;
  disabled?: boolean;
  className?: string;
  variant?: 'default' | 'compact';
}

export function MenuCard({
  name,
  description,
  price,
  category,
  jastipFee = 0,
  image,
  imageFallback,
  onAdd,
  disabled = false,
  className,
  variant = 'default',
}: MenuCardProps) {
  const [isPressed, setIsPressed] = React.useState(false);

  const handleMouseDown = () => setIsPressed(true);
  const handleMouseUp = () => setIsPressed(false);
  const handleMouseLeave = () => setIsPressed(false);

  const formatPrice = (amount: number) => `Rp ${amount.toLocaleString('id-ID')}`;

  if (variant === 'compact') {
    return (
      <motion.button
        onClick={onAdd}
        disabled={disabled}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        whileTap={{ scale: 0.98 }}
        className={cn(
          'w-full p-3 text-left rounded-xl bg-card border border-border',
          'transition-spring duration-200',
          'hover:shadow-warm-sm hover:-translate-y-0.5',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none disabled:hover:translate-y-0',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          className
        )}
        aria-label={`Tambah ${name} - ${formatPrice(price)}`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-foreground truncate">{name}</h4>
            {description && (
              <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{description}</p>
            )}
            <div className="mt-2 flex items-center gap-2">
              <span className="text-sm font-semibold tabular-nums text-primary">{formatPrice(price)}</span>
              {jastipFee > 0 && (
                <Badge variant="outline" className="text-xs bg-warning/10 text-warning border-warning/20">
                  +{formatPrice(jastipFee)}
                </Badge>
              )}
            </div>
          </div>
          <Button
            size="icon"
            variant={disabled ? 'ghost' : 'default'}
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation();
              onAdd?.();
            }}
            aria-label={`Tambah ${name}`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </motion.button>
    );
  }

  return (
    <motion.button
      onClick={onAdd}
      disabled={disabled}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      whileTap={{ scale: 0.98 }}
      className={cn(
        'w-full min-h-[100px] p-4 text-left rounded-xl bg-card border border-border',
        'transition-spring duration-200',
        'hover:shadow-warm-md hover:-translate-y-0.5',
        'active:scale-[0.98] active:shadow-warm-sm',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none disabled:hover:translate-y-0',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        className
      )}
      aria-label={`Tambah ${name} - ${formatPrice(price)}`}
    >
      <div className="flex items-start justify-between gap-3 h-full">
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            {image ? (
              <div className="mb-3 aspect-video rounded-lg overflow-hidden bg-muted">
                <img
                  src={image}
                  alt={name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
            ) : imageFallback ? (
              <div className="mb-3 aspect-video rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                {imageFallback}
              </div>
            ) : null}
            <h4 className="font-medium text-foreground truncate mb-1">{name}</h4>
            {description && (
              <p className="text-xs text-muted-foreground line-clamp-1 mb-2">{description}</p>
            )}
            {category && (
              <Badge variant="neutral" className="text-xs mb-2">
                {category}
              </Badge>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
            <div className="flex flex-col">
              <span className="text-lg font-bold tabular-nums text-primary">{formatPrice(price)}</span>
              {jastipFee > 0 && (
                <Badge variant="outline" className="text-xs bg-warning/10 text-warning border-warning/20 mt-1 w-fit">
                  Fee +{formatPrice(jastipFee)}
                </Badge>
              )}
            </div>
            <Button
              size="icon"
              variant={disabled ? 'ghost' : 'default'}
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                onAdd?.();
              }}
              aria-label={`Tambah ${name}`}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </motion.button>
  );
}

export { MenuCard as default };