import React, { useState } from 'react';

/** Keep gallery layout and alternate text usable when an external image fails. */
export function ResilientImage({ src, alt, loading = 'lazy', ...props }: React.ImgHTMLAttributes<HTMLImageElement>) {
  const [failedSource, setFailedSource] = useState<string>();
  const failed = src !== undefined && failedSource === src;
  return <img {...props} alt={alt} src={failed ? '/image-unavailable.svg' : src}
    loading={loading} decoding="async"
    onError={failed ? undefined : () => setFailedSource(src)} />;
}
