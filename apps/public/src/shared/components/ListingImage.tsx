import Image, { type ImageProps } from 'next/image';
import { cn } from '@/design-system';

const LOCAL_MEDIA = /^https?:\/\/(localhost|127\.0\.0\.1):8080\/media\/files\//;

function isLocalDevMedia(src: string) {
  return LOCAL_MEDIA.test(src);
}

type ListingImageProps = Omit<ImageProps, 'src' | 'alt'> & {
  src: string;
  alt: string;
};

/** Renders listing photos — plain img for local dev media, Next Image for S3/CDN. */
export function ListingImage({ src, alt, className, fill, ...props }: ListingImageProps) {
  if (isLocalDevMedia(src)) {
    const imgClass = cn(fill ? 'absolute inset-0 h-full w-full object-cover' : undefined, className);
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} className={imgClass} />
    );
  }

  return <Image src={src} alt={alt} className={className} fill={fill} {...props} />;
}
