"use client";

import { useState } from "react";

// The title is the accessible link. A failed decorative image reveals the
// underlying topic mark without changing the row's reserved geometry.
export function Thumbnail({ src, priority = false }: { src: string; priority?: boolean }) {
  const [failed, setFailed] = useState("");
  if (failed === src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Existing 480px media variants and local WebP.
    <img
      ref={(image) => {
        // A cached 404 may have fired before React attached onError.
        if (image?.complete && !image.naturalWidth) setFailed(src);
      }}
      src={src}
      alt=""
      width={160}
      height={114}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(src)}
    />
  );
}
