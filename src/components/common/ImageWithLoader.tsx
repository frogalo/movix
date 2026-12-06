"use client";

import { useState, useEffect, useRef } from 'react';

interface ImageWithLoaderProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  loaderSize?: number;
  wrapperClassName?: string;
  fallback?: React.ReactNode;
}

export function ImageWithLoader({ 
  src, 
  alt, 
  className, 
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept for API compatibility
  loaderSize = 40, 
  wrapperClassName = "w-full h-full", 
  fallback,
  ...props 
}: ImageWithLoaderProps) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    // Reset states when source changes
    setLoaded(false);
    setError(false);

    // If image is already cached/complete, set state immediately
    if (imgRef.current && imgRef.current.complete) {
      if (imgRef.current.naturalWidth === 0) {
        setError(true);
      } else {
        setLoaded(true);
      }
    }
  }, [src]);

  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${wrapperClassName}`}>
      {!loaded && !error && (
        // Quiet shimmer instead of a spinner per image: a grid of posters
        // should read as "content arriving", not as dozens of busy indicators.
        <div aria-hidden className="absolute inset-0 z-10 bg-zinc-900 animate-pulse" />
      )}
      {error && fallback ? (
        fallback
      ) : error ? (
        <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-zinc-400 text-xs text-center p-2 leading-tight">
          {alt || null}
        </div>
      ) : (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={`${className || ''} transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(true);
            setError(true);
          }}
          {...props}
        />
      )}
    </div>
  );
}
