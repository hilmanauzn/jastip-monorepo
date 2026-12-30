'use client';

import * as React from 'react';
import { FileText, Image as ImageIcon, UploadCloud, X } from 'lucide-react';
import { cn } from '../utils/cn';
import { Button } from './Button';
import { Progress } from './Progress';

export interface FileUploadProps {
  onFilesSelected?: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  progress?: number | null;
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
  previewUrl?: string | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) {
    const formattedKb = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(kb);
    return `${formattedKb} KB`;
  }
  const mb = kb / 1024;
  const formattedMb = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(mb);
  return `${formattedMb} MB`;
}

function matchesAccept(file: File, accept?: string): boolean {
  const tokens = (accept ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const fileType = (file.type || '').toLowerCase();
  const fileName = file.name.toLowerCase();

  return tokens.some((token) => {
    if (token === '*/*') return true;
    if (token.startsWith('.')) return fileName.endsWith(token);
    if (token.endsWith('/*')) return fileType.startsWith(token.slice(0, -1));
    if (!token.includes('/')) return fileName.endsWith(`.${token}`);
    return fileType === token;
  });
}

/** FileUpload — drop zone dengan validasi, pratinjau gambar, daftar file, dan progress. */
export function FileUpload({
  onFilesSelected,
  accept = 'image/*',
  multiple = false,
  maxSizeMB = 2,
  progress = null,
  label = 'Unggah file',
  helperText,
  error,
  disabled = false,
  className,
  previewUrl,
}: FileUploadProps) {
  const inputId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dragCounter = React.useRef(0);
  const [dragging, setDragging] = React.useState(false);
  const [selectedFiles, setSelectedFiles] = React.useState<File[]>([]);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [objectUrl, setObjectUrl] = React.useState<string | null>(null);

  const firstImage = React.useMemo(
    () => selectedFiles.find((file) => file.type.startsWith('image/')) ?? null,
    [selectedFiles]
  );

  React.useEffect(() => {
    if (previewUrl || !firstImage) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(firstImage);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [firstImage, previewUrl]);

  const previewSrc = previewUrl ?? objectUrl;
  const errorMessage = error ?? validationError;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;
  const describedBy =
    [helperText ? helperId : null, errorMessage ? errorId : null].filter(Boolean).join(' ') ||
    undefined;
  const clampedProgress =
    progress != null ? Math.min(100, Math.max(0, progress)) : null;

  const openPicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const processFiles = (incoming: FileList | File[]) => {
    if (disabled) return;
    const incomingArray = Array.from(incoming);
    const files = multiple ? incomingArray : incomingArray.slice(0, 1);
    if (files.length === 0) return;

    const valid: File[] = [];
    const errors: string[] = [];

    for (const file of files) {
      if (!matchesAccept(file, accept)) {
        errors.push(`Format file "${file.name}" tidak didukung.`);
        continue;
      }
      if (file.size > maxSizeMB * 1024 * 1024) {
        errors.push(`Ukuran file maksimal ${maxSizeMB} MB.`);
        continue;
      }
      valid.push(file);
    }

    setValidationError(errors.length > 0 ? errors.join(' ') : null);
    if (valid.length === 0) return;

    setSelectedFiles((previous) => (multiple ? [...previous, ...valid] : valid));
    onFilesSelected?.(valid);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      processFiles(event.target.files);
    }
    event.target.value = '';
  };

  const handleRemove = (index: number) => {
    setSelectedFiles((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
    setValidationError(null);
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled) return;
    dragCounter.current += 1;
    setDragging(true);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) {
      event.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragCounter.current = Math.max(0, dragCounter.current - 1);
    if (dragCounter.current === 0) {
      setDragging(false);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragCounter.current = 0;
    setDragging(false);
    if (event.dataTransfer.files?.length) {
      processFiles(event.dataTransfer.files);
    }
  };

  return (
    <div className={cn('w-full', className)}>
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-sm font-medium text-foreground"
      >
        {label}
      </label>
      <div
        onClick={openPicker}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        aria-disabled={disabled || undefined}
        className={cn(
          'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-card px-6 py-6 text-center transition-spring duration-200',
          !dragging && 'border-border',
          !disabled && 'cursor-pointer hover:border-primary hover:bg-primary/5',
          dragging && !disabled && 'border-primary bg-primary/5',
          errorMessage && 'border-destructive',
          disabled && 'cursor-not-allowed opacity-60'
        )}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">
            Tarik &amp; lepas file di sini
          </p>
          <p className="text-xs text-muted-foreground">
            Format {accept} &middot; Maksimal {maxSizeMB} MB
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="xl"
          onClick={(event) => {
            event.stopPropagation();
            openPicker();
          }}
          disabled={disabled}
          aria-describedby={describedBy}
        >
          Pilih File
        </Button>
      </div>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleInputChange}
        disabled={disabled}
        className="sr-only"
        tabIndex={-1}
      />

      <div aria-live="polite">
        {errorMessage && (
          <p id={errorId} role="alert" className="mt-2 text-sm text-destructive">
            {errorMessage}
          </p>
        )}
      </div>
      {helperText && !errorMessage && (
        <p id={helperId} className="mt-2 text-sm text-muted-foreground">
          {helperText}
        </p>
      )}

      {previewSrc && (
        <div className="mt-3 overflow-hidden rounded-lg border border-border bg-muted">
          <img src={previewSrc} alt="Pratinjau file" className="h-40 w-full object-cover" />
        </div>
      )}

      {selectedFiles.length > 0 && (
        <ul className="mt-3 space-y-2" aria-label="File terpilih">
          {selectedFiles.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
              className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
            >
              {file.type.startsWith('image/') ? (
                <ImageIcon className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <FileText className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                aria-label="Hapus file"
                onClick={() => handleRemove(index)}
                disabled={disabled}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {clampedProgress != null && (
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Progres unggah</span>
            <span className="font-mono tabular-nums">{Math.round(clampedProgress)}%</span>
          </div>
          <Progress value={clampedProgress} />
        </div>
      )}
    </div>
  );
}
