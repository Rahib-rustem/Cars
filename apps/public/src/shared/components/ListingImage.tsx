import Image, { type ImageProps } from 'next/image';
import { cn } from '@/design-system';

const LOCAL_MEDIA = /^https?:\/\/(localhost|127\.0\.0\.1):8080\/media\/files\//;

function isLocalDevMedia(src: string) {
  return LOCAL_MEDIA.test(src);
}

type ListingImageProps = Omit<ImageProps, 'src' | 'alt'> & {
  src: string;
  alt: string;
  fetchPriority?: 'high' | 'low' | 'auto';
};

/** Renders listing photos — plain img for local dev media or CSS-sized slots; Next Image when fill/size known. */
export function ListingImage({
  src,
  alt,
  className,
  fill,
  width,
  height,
  priority,
  loading,
  fetchPriority,
  onLoad,
  ...props
}: ListingImageProps) {
  const useNativeImg =
    isLocalDevMedia(src) || (!fill && width == null && height == null);

  if (useNativeImg) {
    const imgClass = cn(fill ? 'absolute inset-0 h-full w-full object-cover' : undefined, className);
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        className={imgClass}
        loading={priority ? 'eager' : loading}
        fetchPriority={fetchPriority ?? (priority ? 'high' : 'auto')}
        decoding="async"
        onLoad={onLoad}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      className={className}
      fill={fill}
      width={width}
      height={height}
      priority={priority}
      loading={loading}
      fetchPriority={fetchPriority ?? (priority ? 'high' : undefined)}
      onLoad={onLoad}
      {...props}
    />
  );
}
