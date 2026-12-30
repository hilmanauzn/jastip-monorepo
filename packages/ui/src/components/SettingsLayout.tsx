'use client';

import * as React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '../utils/cn';
import { Button } from './Button';

export interface SettingsSection {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  content: React.ReactNode;
}

export interface SettingsLayoutProps {
  sections: SettingsSection[];
  activeSection?: string;
  onSectionChange?: (id: string) => void;
  onSave?: () => void | Promise<void>;
  onReset?: () => void;
  dirty?: boolean;
  saving?: boolean;
  error?: string;
  successMessage?: string;
  title?: string;
  className?: string;
}

/** SettingsLayout — shell pengaturan dengan tab samping, panel konten, dan action bar lengket. */
export function SettingsLayout({
  sections,
  activeSection,
  onSectionChange,
  onSave,
  onReset,
  dirty = false,
  saving = false,
  error,
  successMessage,
  title = 'Pengaturan',
  className,
}: SettingsLayoutProps) {
  const isControlled = activeSection !== undefined;
  const [internalActive, setInternalActive] = React.useState(sections[0]?.id ?? '');
  const [internalSaving, setInternalSaving] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | undefined>(undefined);
  const [localSaved, setLocalSaved] = React.useState(false);
  const saveTokenRef = React.useRef(0);

  const currentId = isControlled ? activeSection : internalActive;
  const currentSection =
    sections.find((section) => section.id === currentId) ?? sections[0];

  // Pastikan tab aktif tetap valid pada mode uncontrolled.
  React.useEffect(() => {
    if (isControlled) return;
    if (sections.length === 0) return;
    if (!sections.some((section) => section.id === internalActive)) {
      setInternalActive(sections[0].id);
    }
  }, [isControlled, sections, internalActive]);

  // Batalkan update async saat komponen dilepas.
  React.useEffect(
    () => () => {
      saveTokenRef.current += 1;
    },
    []
  );

  // Sembunyikan pesan sukses lokal ketika ada perubahan baru.
  React.useEffect(() => {
    if (dirty) setLocalSaved(false);
  }, [dirty]);

  const selectSection = (id: string) => {
    if (!isControlled) setInternalActive(id);
    onSectionChange?.(id);
  };

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
    prefix: string
  ) => {
    if (sections.length === 0) return;
    let targetIndex: number;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      targetIndex = (index + 1) % sections.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      targetIndex = (index - 1 + sections.length) % sections.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = sections.length - 1;
    } else {
      return;
    }
    const target = sections[targetIndex];
    if (!target) return;
    event.preventDefault();
    selectSection(target.id);
    document.getElementById(`${prefix}-${target.id}`)?.focus();
  };

  const handleSave = async () => {
    if (!onSave || internalSaving) return;
    const token = saveTokenRef.current + 1;
    saveTokenRef.current = token;
    setInternalSaving(true);
    setLocalError(undefined);
    setLocalSaved(false);
    try {
      await onSave();
      if (saveTokenRef.current !== token) return;
      setLocalSaved(true);
    } catch {
      if (saveTokenRef.current !== token) return;
      setLocalError('Gagal menyimpan perubahan. Coba lagi sebentar ya.');
    } finally {
      if (saveTokenRef.current === token) {
        setInternalSaving(false);
      }
    }
  };

  const handleReset = () => {
    setLocalError(undefined);
    setLocalSaved(false);
    onReset?.();
  };

  const isSaving = saving || internalSaving;
  const statusSuccess = !dirty
    ? localSaved
      ? 'Perubahan berhasil disimpan.'
      : successMessage
    : undefined;
  const statusError = localError ?? error;

  const renderTab = (
    section: SettingsSection,
    index: number,
    prefix: string,
    vertical: boolean
  ) => {
    const isActive = currentSection?.id === section.id;
    return (
      <button
        key={`${prefix}-${section.id}`}
        id={`${prefix}-${section.id}`}
        type="button"
        role="tab"
        aria-selected={isActive}
        aria-controls={`settings-panel-${section.id}`}
        tabIndex={isActive ? 0 : -1}
        onClick={() => selectSection(section.id)}
        onKeyDown={(event) => handleTabKeyDown(event, index, prefix)}
        className={cn(
          'flex min-h-[48px] items-center gap-2 text-sm font-medium transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          vertical
            ? 'w-full justify-start rounded-md border-l-2 px-3 py-2'
            : 'shrink-0 whitespace-nowrap rounded-full border px-4 py-2',
          vertical
            ? isActive
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground'
            : isActive
              ? 'border-primary/30 bg-primary/10 text-primary'
              : 'border-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground'
        )}
      >
        {section.icon && (
          <span className="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
            {section.icon}
          </span>
        )}
        <span>{section.label}</span>
      </button>
    );
  };

  return (
    <div className={cn('flex flex-col gap-5', className)}>
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>

      <div className="flex flex-col gap-5 lg:flex-row">
        <div role="tablist" aria-orientation="vertical" aria-label="Bagian pengaturan" className="hidden w-64 shrink-0 flex-col gap-1 lg:flex">
          {sections.map((section, index) =>
            renderTab(section, index, 'settings-tab-desktop', true)
          )}
        </div>

        <div role="tablist" aria-label="Bagian pengaturan" className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {sections.map((section, index) =>
            renderTab(section, index, 'settings-tab-mobile', false)
          )}
        </div>

        <div className="min-w-0 flex-1">
          {currentSection ? (
            <div
              id={`settings-panel-${currentSection.id}`}
              role="tabpanel"
              aria-labelledby={`settings-tab-desktop-${currentSection.id}`}
              tabIndex={0}
              className="rounded-xl border border-border bg-card p-5 shadow-warm-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
            >
              <h2 className="text-lg font-semibold text-foreground">{currentSection.label}</h2>
              {currentSection.description && (
                <p className="mt-1 text-sm text-muted-foreground">{currentSection.description}</p>
              )}
              <div className="mt-5">{currentSection.content}</div>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground shadow-warm-sm">
              Belum ada bagian pengaturan.
            </div>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 z-20 mt-1 rounded-t-xl border-t border-border bg-card/95 px-4 py-4 shadow-warm-md backdrop-blur sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            {dirty && (
              <p className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-3 py-1 text-sm font-medium text-warning">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Perubahan belum disimpan
              </p>
            )}
            {!dirty && statusSuccess && (
              <p role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-sm font-medium text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {statusSuccess}
              </p>
            )}
            <div aria-live="assertive" aria-atomic="true">
              {statusError && (
                <p role="alert" className="text-sm text-destructive">
                  {statusError}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:items-center">
            {onReset && (
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                disabled={isSaving}
                className="min-h-[48px]"
              >
                Reset
              </Button>
            )}
            <Button
              type="button"
              onClick={handleSave}
              loading={isSaving}
              loadingText="Menyimpan..."
              disabled={!dirty || isSaving || !onSave}
              className="min-h-[48px]"
            >
              Simpan Perubahan
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
