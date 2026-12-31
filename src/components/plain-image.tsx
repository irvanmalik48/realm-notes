/* eslint-disable @next/next/no-img-element */

/** A picture that is already small or comes from any host, so next/image has nothing to add. */
export function PlainImage({
  alt,
  ...props
}: React.ComponentProps<"img"> & { alt: string }) {
  // biome-ignore lint/performance/noImgElement: see above
  return <img alt={alt} referrerPolicy="no-referrer" {...props} />;
}
