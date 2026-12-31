"use client";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/** A button that shows only an icon, and its name when pointed at or focused. */
export function TipButton({
  label,
  keys,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "aria-label" | "title"> & {
  label: string;
  /** The shortcut that does the same. */
  keys?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" aria-label={label} {...props} />}
      />
      <TooltipContent>
        {label}
        {keys ? <span className="opacity-60">{keys}</span> : null}
      </TooltipContent>
    </Tooltip>
  );
}
