import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { getDomain, getFaviconFallback } from '../lib/storage';

interface FaviconProps {
  url: string;
  favIconUrl?: string;
  size?: 'sm' | 'md';
}

export function Favicon({ url, favIconUrl, size = 'sm' }: FaviconProps) {
  const [failed, setFailed] = useState(false);
  const src = getFaviconFallback(url, favIconUrl);
  const dim = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  useEffect(() => {
    setFailed(false);
  }, [url, favIconUrl]);

  if (!src || failed) {
    const letter = getDomain(url).charAt(0).toUpperCase();
    return (
      <span
        className={`${dim} inline-flex shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] font-semibold text-zinc-400`}
      >
        {letter || <Globe className="h-3 w-3" />}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${dim} shrink-0 rounded-sm object-contain`}
    />
  );
}
