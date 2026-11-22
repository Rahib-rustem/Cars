'use client';

import * as React from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  closestCenter,
  defaultDropAnimationSideEffects,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DropAnimation,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '../../cn';
import { Button } from '../Button';
import { Spinner } from '../Spinner';
import { CameraIcon, StarIcon, TrashIcon } from '../icons';
import { CarAngleArt, type PhotoAngleGuideItem } from './ListingMediaGuide';

const SLOT_SIZE = 'h-[120px] w-[120px]';

export interface PhotoUploadSlotsLabels {
  photosTitle: string;
  prohibitedLabel: string;
  prohibitedText: string;
  addPhoto: string;
  photoLimits: (min: number, max: number) => string;
  primaryBadge: string;
  setPrimary: string;
  remove: string;
  openFullscreen: string;
  dragToReorder: string;
  uploading: string;
}

interface Props {
  imageUrls: string[];
  maxImages: number;
  minImages?: number;
  uploadingUrls?: string[];
  labels: PhotoUploadSlotsLabels;
  guideAngles: PhotoAngleGuideItem[];
  onUploadClick: () => void;
  onFilesDropped?: (files: File[]) => void;
  onRemove: (url: string) => void;
  onReorder: (nextUrls: string[]) => void;
  onSetPrimary?: (index: number) => void;
  onPreview?: (index: number) => void;
  className?: string;
}

const dropAnimation: DropAnimation = {
  duration: 200,
  easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
  sideEffects: defaultDropAnimationSideEffects({
    styles: { active: { opacity: '0.3' } },
  }),
};

function GhostSlot({ angle }: { angle: PhotoAngleGuideItem }) {
  return (
    <div
      className={cn(
        SLOT_SIZE,
        'flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-gray-200/90 bg-white px-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
      )}
    >
      <div className="flex h-[58px] w-full items-center justify-center">
        <CarAngleArt angleId={angle.id} />
      </div>
      <span className="text-center text-[11px] font-medium leading-tight text-gray-600">{angle.label}</span>
    </div>
  );
}

function PhotoTileFace({
  url,
  isPrimary,
  isUploading,
  labels,
  isDragging,
  overlay,
}: {
  url: string;
  isPrimary: boolean;
  isUploading?: boolean;
  labels: PhotoUploadSlotsLabels;
  isDragging?: boolean;
  overlay?: boolean;
}) {
  return (
    <div
      className={cn(
        SLOT_SIZE,
        'relative shrink-0 overflow-hidden rounded-xl border bg-gray-100',
        isPrimary ? 'border-primary-500 ring-2 ring-primary-500/30' : 'border-gray-200',
        isDragging && !overlay && 'opacity-30',
        overlay && 'scale-[1.04] shadow-2xl ring-2 ring-primary-500/50',
      )}
    >
      {/* Nothing local is shown while the photo uploads — the tile shows the server's stored copy
          once it answers, so the preview is exactly what the listing will show. */}
      {!isUploading && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          draggable={false}
          className="pointer-events-none h-full w-full select-none object-cover"
        />
      )}
      {isPrimary && (
        <span className="pointer-events-none absolute left-1.5 top-1.5 z-[1] rounded bg-primary-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
          {labels.primaryBadge}
        </span>
      )}
      {isUploading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 bg-black/60 backdrop-blur-[2px]">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 ring-1 ring-white/25">
            <Spinner size={22} className="text-white" />
          </span>
          <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-semibold text-white">
            {labels.uploading}
          </span>
        </div>
      )}
    </div>
  );
}

function SortablePhotoTile({
  url,
  index,
  isPrimary,
  isUploading,
  labels,
  onRemove,
  onSetPrimary,
  onPreview,
}: {
  url: string;
  index: number;
  isPrimary: boolean;
  isUploading?: boolean;
  labels: PhotoUploadSlotsLabels;
  onRemove: (url: string) => void;
  onSetPrimary?: (index: number) => void;
  onPreview?: (index: number) => void;
}) {
  const dragMovedRef = React.useRef(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: url,
    disabled: !!isUploading,
    animateLayoutChanges: () => false,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? undefined : (transition ?? 'transform 180ms cubic-bezier(0.25, 1, 0.5, 1)'),
    willChange: 'transform',
    zIndex: isDragging ? 30 : undefined,
    cursor: isUploading ? 'default' : isDragging ? 'grabbing' : 'grab',
    touchAction: 'none',
  };

  React.useEffect(() => {
    if (isDragging) dragMovedRef.current = true;
  }, [isDragging]);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative shrink-0"
      {...attributes}
      {...listeners}
      aria-label={labels.dragToReorder}
      onClick={() => {
        if (isUploading) return;
        if (dragMovedRef.current) {
          dragMovedRef.current = false;
          return;
        }
        onPreview?.(index);
      }}
    >
      <PhotoTileFace
        url={url}
        isPrimary={isPrimary}
        isUploading={isUploading}
        labels={labels}
        isDragging={isDragging}
      />

      {!isUploading && (
        <div
          className="absolute right-1 top-1 z-10 flex gap-0.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:duration-150 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {!isPrimary && onSetPrimary && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-md bg-black/50 p-0 text-white hover:bg-black/70"
              aria-label={labels.setPrimary}
              onClick={() => onSetPrimary(index)}
            >
              <StarIcon size={12} />
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-md bg-black/50 p-0 text-white hover:bg-red-600"
            aria-label={labels.remove}
            onClick={() => onRemove(url)}
          >
            <TrashIcon size={12} />
          </Button>
        </div>
      )}
    </div>
  );
}

export function PhotoUploadSlots({
  imageUrls,
  maxImages,
  minImages = 3,
  uploadingUrls = [],
  labels,
  guideAngles,
  onUploadClick,
  onFilesDropped,
  onRemove,
  onReorder,
  onSetPrimary,
  onPreview,
  className,
}: Props) {
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [fileDragOver, setFileDragOver] = React.useState(false);
  const uploadingSet = React.useMemo(() => new Set(uploadingUrls), [uploadingUrls]);
  const requiredSlots = guideAngles.slice(0, 3);
  const extraImages = imageUrls.slice(requiredSlots.length);
  const canAdd = imageUrls.length < maxImages;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 8 },
    }),
  );

  const activeUrl = activeId && imageUrls.includes(activeId) ? activeId : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over || active.id === over.id) return;
    const oldIndex = imageUrls.indexOf(String(active.id));
    const newIndex = imageUrls.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(imageUrls, oldIndex, newIndex));
  }

  function collectImageFiles(dt: DataTransfer | null): File[] {
    if (!dt?.files?.length) return [];
    // a file the OS gave no type (no extension) still goes to the bytes check, not the bin
    return Array.from(dt.files).filter((f) => !f.type || f.type.startsWith('image/'));
  }

  return (
    <section className={cn('space-y-3', className)}>
      <h3 className="text-base font-bold text-gray-900">
        {labels.photosTitle}
        <span className="text-red-500"> *</span>
      </h3>

      <div className="rounded-xl bg-[#f0f2f8] px-3 py-2.5 text-sm text-gray-700">
        <span className="font-semibold text-[#e8537a]">{labels.prohibitedLabel}</span>
        {' '}
        {labels.prohibitedText}
      </div>

      {imageUrls.length > 1 && (
        <p className="text-sm text-gray-500">{labels.dragToReorder}</p>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext items={imageUrls} strategy={rectSortingStrategy}>
          <div
            className={cn(
              'flex flex-wrap gap-2.5 rounded-xl transition-colors duration-150',
              fileDragOver && 'bg-primary-50/50 ring-2 ring-primary-400/40 ring-offset-2',
            )}
            onDragOver={(e) => {
              if (!onFilesDropped || !canAdd) return;
              // Only highlight for OS file drags, not our sortable pointer drag.
              if (![...e.dataTransfer.types].includes('Files')) return;
              e.preventDefault();
              e.stopPropagation();
              setFileDragOver(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setFileDragOver(false);
            }}
            onDrop={(e) => {
              if (!onFilesDropped || !canAdd) return;
              if (![...e.dataTransfer.types].includes('Files')) return;
              e.preventDefault();
              e.stopPropagation();
              setFileDragOver(false);
              const files = collectImageFiles(e.dataTransfer);
              if (files.length) onFilesDropped(files);
            }}
          >
            {requiredSlots.map((angle, index) => {
              const url = imageUrls[index];
              if (url) {
                return (
                  <SortablePhotoTile
                    key={url}
                    url={url}
                    index={index}
                    isPrimary={index === 0}
                    isUploading={uploadingSet.has(url)}
                    labels={labels}
                    onRemove={onRemove}
                    onSetPrimary={onSetPrimary}
                    onPreview={onPreview}
                  />
                );
              }
              return <GhostSlot key={angle.id} angle={angle} />;
            })}

            {extraImages.map((url, offset) => {
              const index = requiredSlots.length + offset;
              return (
                <SortablePhotoTile
                  key={url}
                  url={url}
                  index={index}
                  isPrimary={index === 0}
                  isUploading={uploadingSet.has(url)}
                  labels={labels}
                  onRemove={onRemove}
                  onSetPrimary={onSetPrimary}
                  onPreview={onPreview}
                />
              );
            })}

            {canAdd && (
              <Button
                type="button"
                variant="ghost"
                size="auto"
                onClick={onUploadClick}
                className={cn(
                  SLOT_SIZE,
                  'flex shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-primary-400 bg-white hover:border-primary-500 hover:bg-primary-50/30',
                )}
                aria-label={labels.addPhoto}
              >
                <CameraIcon size={28} className="text-primary-500" />
                <span className="px-1 text-center text-xs font-medium leading-tight text-primary-600">
                  {labels.addPhoto}
                </span>
              </Button>
            )}
          </div>
        </SortableContext>

        <DragOverlay dropAnimation={dropAnimation}>
          {activeUrl ? (
            <PhotoTileFace
              url={activeUrl}
              isPrimary={imageUrls[0] === activeUrl}
              labels={labels}
              overlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      <p className="text-sm text-gray-600">{labels.photoLimits(minImages, maxImages)}</p>
    </section>
  );
}
