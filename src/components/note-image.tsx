"use client";

import { ImageOff } from "lucide-react";
import { useState } from "react";
import { PlainImage } from "@/components/plain-image";
import { Button } from "@/components/ui/button";

const hostOf = (src: string) => {
  try {
    const { protocol, host } = new URL(src);
    return protocol === "https:" ? host : null;
  } catch {
    return null;
  }
};

/**
 * A picture in a note. One from another site loads only when asked for, because that site
 * learns when and from where it is opened, which matters for text copied from elsewhere.
 */
export function NoteImage({ src, alt }: { src?: string; alt: string }) {
  const own = src?.startsWith("/images/") ?? false;
  const host = src && !own ? hostOf(src) : null;
  const [shown, setShown] = useState(own);
  const [broken, setBroken] = useState(false);

  if (src && shown && !broken)
    return (
      <PlainImage
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setBroken(true)}
      />
    );
  if (host && !broken)
    return (
      <Button
        variant="outline"
        className="h-auto max-w-full py-2 whitespace-normal"
        onClick={() => setShown(true)}
      >
        Show the picture from {host}
      </Button>
    );
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <ImageOff className="size-4 shrink-0" aria-hidden />
      {alt ? `${alt} cannot be shown` : "This picture cannot be shown"}
    </span>
  );
}
