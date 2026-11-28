import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileText, Trash2, UploadCloud } from "lucide-react";
import { cn } from "cn";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  CompoundContainer,
  type CompoundContainerProps,
} from "~/puck/components/container";
import { ErrorBoundary } from "~/puck/components/error-boundary";
import { useIsEditorMode } from "~/puck/context/is-editor-mode-context";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export type FileUploadStatus = "idle" | "uploading" | "success" | "error";
export type FileRejectionReason =
  | "invalid-type"
  | "file-too-large"
  | "too-many-files";

export interface UploadedFileItem {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType?: string;
}

export interface FileRejection {
  name: string;
  reason: FileRejectionReason;
  message: string;
}

export interface FileValidationRules {
  accept?: string;
  maxSizeMb?: number;
  maxFiles?: number;
  multiple?: boolean;
}

export interface FileUploadViewProps {
  title: string;
  description?: string;
  badgeLabel?: string;
  dropzoneTitle?: string;
  dropzoneHint?: string;
  accept?: string;
  maxSizeMb?: number;
  maxFiles?: number;
  multiple?: boolean;
  disabled?: boolean;
  status?: FileUploadStatus;
  progress?: number;
  statusMessage?: string;
  defaultFiles?: UploadedFileItem[];
  files?: UploadedFileItem[];
  emptyMessage?: string;
  padding?: CompoundContainerProps["padding"];
  onFilesSelected?: (files: File[]) => void;
  onFilesChange?: (files: UploadedFileItem[]) => void;
  onFileRemove?: (file: UploadedFileItem) => void;
  onFileReject?: (rejections: FileRejection[]) => void;
}

export function formatFileSizePtBr(bytes: number): string {
  const safeBytes = Number.isFinite(bytes) && bytes >= 0 ? bytes : 0;
  if (safeBytes < 1024) {
    return `${Math.round(safeBytes)} B`;
  }
  const kb = safeBytes / 1024;
  if (kb < 1024) {
    return `${new Intl.NumberFormat("pt-BR", {
      maximumFractionDigits: 1,
    }).format(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(mb)} MB`;
}

function matchesAcceptToken(
  fileName: string,
  mimeType: string,
  token: string
): boolean {
  const cleanToken = token.trim().toLowerCase();
  if (!cleanToken) return true;
  const cleanName = fileName.toLowerCase();
  const cleanMime = mimeType.toLowerCase();

  if (cleanToken.startsWith(".")) {
    return cleanName.endsWith(cleanToken);
  }
  if (cleanToken.endsWith("/*")) {
    const prefix = cleanToken.slice(0, -1);
    return cleanMime.startsWith(prefix);
  }
  return cleanMime === cleanToken;
}

export function validateSelectedFiles(
  incoming: Array<{ name: string; size: number; type?: string }>,
  existingCount: number,
  rules: FileValidationRules
): { acceptedIndices: number[]; rejections: FileRejection[] } {
  const acceptedIndices: number[] = [];
  const rejections: FileRejection[] = [];
  const acceptTokens = (rules.accept ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const maxBytes =
    typeof rules.maxSizeMb === "number" &&
    Number.isFinite(rules.maxSizeMb) &&
    rules.maxSizeMb > 0
      ? rules.maxSizeMb * 1024 * 1024
      : null;

  const isSingle = rules.multiple === false;
  const configuredMax =
    typeof rules.maxFiles === "number" &&
    Number.isFinite(rules.maxFiles) &&
    rules.maxFiles > 0
      ? Math.floor(rules.maxFiles)
      : Infinity;
  const maxSlots = isSingle ? 1 : configuredMax;

  incoming.forEach((file, index) => {
    const projectedCount = isSingle
      ? acceptedIndices.length
      : existingCount + acceptedIndices.length;

    if (projectedCount >= maxSlots) {
      rejections.push({
        name: file.name,
        reason: "too-many-files",
        message: `"${file.name}" excedeu o limite máximo de ${maxSlots} arquivo(s).`,
      });
      return;
    }

    if (
      acceptTokens.length > 0 &&
      !acceptTokens.some((token) =>
        matchesAcceptToken(file.name, file.type ?? "", token)
      )
    ) {
      rejections.push({
        name: file.name,
        reason: "invalid-type",
        message: `"${file.name}" não corresponde aos tipos permitidos (${rules.accept}).`,
      });
      return;
    }

    if (maxBytes !== null && file.size > maxBytes) {
      rejections.push({
        name: file.name,
        reason: "file-too-large",
        message: `"${file.name}" excede o limite de ${rules.maxSizeMb} MB.`,
      });
      return;
    }

    acceptedIndices.push(index);
  });

  return { acceptedIndices, rejections };
}

function buildFilesSignature(list: UploadedFileItem[]): string {
  return list.map((item) => `${item.id}:${item.name}:${item.sizeBytes}`).join("|");
}

export const FileUpload = ({
  title,
  description,
  badgeLabel,
  dropzoneTitle = "Arraste arquivos aqui ou selecione no dispositivo",
  dropzoneHint,
  accept = ".pdf,.png,.jpg,.jpeg,.csv,.xlsx",
  maxSizeMb = 10,
  maxFiles = 5,
  multiple = true,
  disabled = false,
  status = "idle",
  progress = 0,
  statusMessage,
  defaultFiles = [],
  files,
  emptyMessage = "Nenhum arquivo selecionado até o momento.",
  padding,
  onFilesSelected,
  onFilesChange,
  onFileRemove,
  onFileReject,
}: FileUploadViewProps) => {
  const isEditorMode = useIsEditorMode();
  const baseId = useId();
  const safeDefaultFiles = Array.isArray(defaultFiles) ? defaultFiles : [];
  const defaultSig = buildFilesSignature(safeDefaultFiles);

  const [fileState, setFileState] = useState<{
    defaultSig: string;
    items: UploadedFileItem[];
  }>(() => ({ defaultSig, items: safeDefaultFiles }));

  if (fileState.defaultSig !== defaultSig) {
    setFileState({ defaultSig, items: safeDefaultFiles });
  }

  const isControlled = files !== undefined;
  const activeFiles = isControlled
    ? Array.isArray(files)
      ? files
      : []
    : fileState.items;

  const [isDragOver, setIsDragOver] = useState(false);
  const [rejections, setRejections] = useState<FileRejection[]>([]);
  const [localInfoMessage, setLocalInfoMessage] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const selectButtonRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const pendingFocusIndexRef = useRef<number | null>(null);

  useIsomorphicLayoutEffect(() => {
    const targetIdx = pendingFocusIndexRef.current;
    if (targetIdx === null) return;
    pendingFocusIndexRef.current = null;

    const removeButtons = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>(
        'button[data-slot="remove-file"]'
      ) ?? []
    );
    const nextButton =
      removeButtons[targetIdx] ?? removeButtons[removeButtons.length - 1];
    if (nextButton) {
      nextButton.focus({ preventScroll: true });
      return;
    }
    selectButtonRef.current?.focus({ preventScroll: true });
  });

  const resolvedHint =
    dropzoneHint?.trim() ||
    `Tipos aceitos: ${accept || "qualquer formato"} · Até ${maxSizeMb} MB por arquivo (máx. ${multiple ? maxFiles : 1}).`;

  const clampedProgress =
    typeof progress === "number" && Number.isFinite(progress)
      ? Math.min(100, Math.max(0, Math.round(progress)))
      : 0;

  const handleIncoming = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || isEditorMode || disabled) {
      return;
    }

    const incomingFiles = Array.from(fileList);
    const { acceptedIndices, rejections: nextRejections } = validateSelectedFiles(
      incomingFiles.map((file) => ({
        name: file.name,
        size: file.size,
        type: file.type,
      })),
      activeFiles.length,
      { accept, maxSizeMb, maxFiles, multiple }
    );

    setRejections(nextRejections);
    if (nextRejections.length > 0) {
      onFileReject?.(nextRejections);
    }

    if (acceptedIndices.length === 0) {
      return;
    }

    const acceptedNative = acceptedIndices.map((idx) => incomingFiles[idx]);
    const acceptedEntries: UploadedFileItem[] = acceptedNative.map(
      (file, idx) => ({
        id: `local-${Date.now()}-${idx}-${file.name}`,
        name: file.name,
        sizeBytes: file.size,
        mimeType: file.type || undefined,
      })
    );

    const nextItems =
      multiple === false
        ? acceptedEntries.slice(0, 1)
        : [...activeFiles, ...acceptedEntries];

    if (!isControlled) {
      setFileState({ defaultSig, items: nextItems });
    }

    onFilesSelected?.(acceptedNative);
    onFilesChange?.(nextItems);

    if (!onFilesSelected && !onFilesChange) {
      setLocalInfoMessage(
        `${acceptedEntries.length} arquivo(s) selecionado(s) localmente; conecte onFilesSelected para enviar ao servidor.`
      );
    } else {
      setLocalInfoMessage(null);
    }
  };

  const handleRemove = (item: UploadedFileItem, index: number) => {
    if (isEditorMode || disabled) return;
    if (
      typeof document !== "undefined" &&
      document.activeElement instanceof HTMLElement &&
      document.activeElement.dataset.slot === "remove-file"
    ) {
      pendingFocusIndexRef.current = index;
    }

    const nextItems = activeFiles.filter((candidate) => candidate.id !== item.id);
    if (!isControlled) {
      setFileState({ defaultSig, items: nextItems });
    }
    setRejections([]);
    setLocalInfoMessage(null);
    onFileRemove?.(item);
    onFilesChange?.(nextItems);
  };

  const triggerFilePicker = () => {
    if (isEditorMode || disabled) return;
    inputRef.current?.click();
  };

  return (
    <CompoundContainer padding={padding}>
      <ErrorBoundary>
        <Card className="min-w-0">
          <CardHeader>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <UploadCloud
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <CardTitle className="truncate">{title}</CardTitle>
              </div>
              {description ? (
                <CardDescription>{description}</CardDescription>
              ) : null}
            </div>
            {badgeLabel ? (
              <CardAction>
                <Badge variant="secondary">{badgeLabel}</Badge>
              </CardAction>
            ) : null}
          </CardHeader>

          <CardContent className="min-w-0 space-y-4">
            <div
              role="region"
              aria-label={
                typeof title === "string" && title.trim()
                  ? title
                  : "Área de upload de arquivos"
              }
              data-slot="dropzone"
              data-drag-over={isDragOver ? "true" : undefined}
              data-disabled={disabled ? "true" : undefined}
              onDragEnter={(event) => {
                event.preventDefault();
                if (!isEditorMode && !disabled) setIsDragOver(true);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                if (!isEditorMode && !disabled) setIsDragOver(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                setIsDragOver(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setIsDragOver(false);
                if (!isEditorMode && !disabled) {
                  handleIncoming(event.dataTransfer?.files ?? null);
                }
              }}
              className={cn(
                "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors motion-reduce:transition-none",
                isDragOver
                  ? "border-primary bg-primary/5"
                  : "border-border bg-muted/20",
                disabled && "cursor-not-allowed opacity-60"
              )}
            >
              <input
                ref={inputRef}
                id={`${baseId}-file-input`}
                data-slot="file-input"
                type="file"
                accept={accept || undefined}
                multiple={multiple}
                disabled={disabled || isEditorMode}
                tabIndex={-1}
                aria-hidden="true"
                className="sr-only"
                onChange={(event) => {
                  handleIncoming(event.target.files);
                  event.target.value = "";
                }}
              />

              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full border border-border bg-background text-primary"
              >
                <UploadCloud className="size-5" />
              </span>

              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  {dropzoneTitle}
                </p>
                <p className="max-w-md text-xs text-muted-foreground break-words">
                  {resolvedHint}
                </p>
              </div>

              <Button
                ref={selectButtonRef}
                type="button"
                variant="outline"
                size="sm"
                data-slot="select-files-button"
                disabled={disabled}
                onClick={triggerFilePicker}
              >
                Selecionar arquivos
              </Button>
            </div>

            {status === "uploading" ? (
              <div
                data-slot="upload-progress"
                className="space-y-1.5 rounded-lg border border-border bg-muted/20 px-3 py-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">
                    {statusMessage || "Transferência em andamento..."}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {clampedProgress}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Progresso de envio"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={clampedProgress}
                  className="h-2 w-full overflow-hidden rounded-full bg-muted"
                >
                  <div
                    style={{ width: `${clampedProgress}%` }}
                    className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out motion-reduce:transition-none"
                  />
                </div>
              </div>
            ) : null}

            {status === "error" ? (
              <div
                role="alert"
                data-slot="upload-status-error"
                className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  {statusMessage ||
                    "Não foi possível concluir o envio dos arquivos."}
                </span>
              </div>
            ) : null}

            {status === "success" ? (
              <div
                role="status"
                data-slot="upload-status-success"
                className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-medium text-primary"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  {statusMessage || "Envio confirmado pelo serviço de destino."}
                </span>
              </div>
            ) : null}

            {rejections.length > 0 ? (
              <div
                role="alert"
                data-slot="upload-rejection"
                className="space-y-1 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {rejections.map((rejection, idx) => (
                  <p key={`${rejection.name}-${idx}`} className="font-medium">
                    {rejection.message}
                  </p>
                ))}
              </div>
            ) : null}

            {localInfoMessage ? (
              <p
                role="status"
                data-slot="upload-demo-status"
                className="rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
              >
                {localInfoMessage}
              </p>
            ) : null}

            {activeFiles.length === 0 ? (
              <p
                role="status"
                className="text-center text-xs text-muted-foreground"
              >
                {emptyMessage}
              </p>
            ) : (
              <ul
                ref={listRef}
                aria-label="Arquivos selecionados"
                className="overflow-hidden rounded-xl border border-border/80 bg-card"
              >
                {activeFiles.map((file, index) => (
                  <Fragment key={file.id}>
                    {index > 0 ? <div className="h-px bg-border" /> : null}
                    <li
                      data-slot="uploaded-file-item"
                      className="flex min-w-0 items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground"
                        >
                          <FileText className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">
                            {file.name}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {formatFileSizePtBr(file.sizeBytes)} ·{" "}
                            {status === "success"
                              ? "Enviado"
                              : status === "error"
                                ? "Falha no envio"
                                : "Pronto para envio"}
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        data-slot="remove-file"
                        disabled={disabled}
                        aria-label={`Remover ${file.name}`}
                        onClick={() => handleRemove(file, index)}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </li>
                  </Fragment>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </ErrorBoundary>
    </CompoundContainer>
  );
};
