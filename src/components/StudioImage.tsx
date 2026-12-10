import { useState } from 'react';
import { Camera } from 'lucide-react';

interface StudioImageProps {
  src?: string;
  alt: string;
  placeholderTitle?: string;
  placeholderSubtitle?: string;
  className?: string;
  imgClassName?: string;
  loading?: 'lazy' | 'eager';
}

export function StudioImage({
  src,
  alt,
  placeholderTitle = 'Photograph Placeholder',
  placeholderSubtitle = 'Replaceable with original studio photography via Admin',
  className = '',
  imgClassName = 'w-full h-full object-cover object-top',
  loading = 'lazy',
}: StudioImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex flex-col items-center justify-center text-center p-8 bg-gradient-to-br from-[#F7F8F5] via-[#DAF1DE]/35 to-[#235347]/15 border border-[#171C19]/10 ${className}`}
      >
        <div className="w-12 h-12 flex items-center justify-center border border-[#235347]/25 bg-white/80 text-[#235347] mb-4">
          <Camera className="w-5 h-5" aria-hidden="true" />
        </div>
        <p className="font-editorial text-lg text-[#171C19] font-medium max-w-xs">
          {placeholderTitle}
        </p>
        <p className="mt-1.5 text-xs text-[#171C19]/60 max-w-xs leading-relaxed">
          {placeholderSubtitle}
        </p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#171C19]/5 ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}
