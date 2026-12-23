"use client";

import { useState, type ReactEventHandler } from "react";
import Image from "next/image";
import { cn } from "@/utils/cn";

interface AdaptiveEventImageProps {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  eager?: boolean;
  coverClassName?: string;
  containClassName?: string;
  onWideDetect?: (isWide: boolean) => void;
  onError?: () => void;
}

/**
 * Renders event banners cleanly across aspect ratios:
 * - Standard photos (ratio <= 2.1) fill edge-to-edge with `object-cover`.
 * - Ultra-wide text posters (ratio > 2.1, e.g. 3.5:1 fest banners) switch to a blurred
 *   fill backdrop + uncropped `object-contain` foreground so logos and titles are never cut off.
 */
export function AdaptiveEventImage({
  src,
  alt,
  sizes,
  priority = false,
  eager = false,
  coverClassName,
  containClassName,
  onWideDetect,
  onError,
}: AdaptiveEventImageProps) {
  const [isWide, setIsWide] = useState(false);

  const handleLoad: ReactEventHandler<HTMLImageElement> = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) {
      const ratio = naturalWidth / naturalHeight;
      // Ultra-wide (e.g. 3.5:1) or compact/square/4:3 posters (<1.45) crop heavily in 16:9/2.8:1 frames
      const needsContain = ratio > 2.1 || ratio < 1.45;
      setIsWide(needsContain);
      onWideDetect?.(needsContain);
    }
  };

  const loadingMode = priority ? undefined : eager ? "eager" : undefined;

  if (isWide) {
    return (
      <>
        <Image
          src={src}
          alt=""
          aria-hidden
          fill
          loading={loadingMode}
          sizes={sizes}
          className="object-cover scale-125 blur-2xl opacity-55"
        />
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          loading={loadingMode}
          sizes={sizes}
          onLoad={handleLoad}
          onError={onError}
          className={cn("object-contain", containClassName)}
        />
      </>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      loading={loadingMode}
      sizes={sizes}
      onLoad={handleLoad}
      onError={onError}
      className={cn("object-cover", coverClassName)}
    />
  );
}
