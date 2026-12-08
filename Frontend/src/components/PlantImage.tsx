import { useEffect, useState } from 'react';

interface PlantImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function PlantImage({ src, alt, className = '' }: PlantImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-jungle-surface-soft via-jungle-card to-jungle-bg flex flex-col items-center justify-center p-2 text-center`}
        role="img"
        aria-label={alt}
      >
        <span className="material-symbols-outlined text-3xl text-jungle-sage material-symbols-filled" aria-hidden="true">
          local_florist
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
