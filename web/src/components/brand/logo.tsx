import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

type LogoProps = {
  /** Render the "Health Information Portal" subtitle beneath the wordmark. */
  showSubtitle?: boolean;
  /** Wrap the logo in a link to the given href. */
  href?: string;
  /** Pixel height of the logo mark. Width scales to the logo's aspect ratio. */
  size?: number;
  /** Render only the square brand mark (no wordmark) — used for the collapsed rail. */
  iconOnly?: boolean;
  className?: string;
};

/**
 * VaxiLink brand logo. The default PNG contains the "VaxiLink" wordmark; the
 * `iconOnly` variant renders just the square brand mark for compact contexts.
 */
export function Logo({
  showSubtitle = false,
  href,
  size = 32,
  iconOnly = false,
  className,
}: LogoProps) {
  const mark = (
    <span className="flex items-center gap-2">
      <Image
        src={iconOnly ? "/vaxilink-mark.png" : "/vaxilink-logo.png"}
        alt="VaxiLink"
        width={iconOnly ? size : Math.round(size * 3.2)}
        height={size}
        priority
      />
    </span>
  );

  const content = showSubtitle ? (
    <span className="flex flex-col gap-0.5">
      {mark}
      <span className="pl-0.5 text-[11px] font-medium tracking-wide text-muted-foreground">
        Health Information Portal
      </span>
    </span>
  ) : (
    mark
  );

  if (href) {
    return (
      <Link
        href={href}
        className={cn("inline-flex shrink-0 items-center", className)}
      >
        {content}
      </Link>
    );
  }

  return (
    <span className={cn("inline-flex shrink-0 items-center", className)}>
      {content}
    </span>
  );
}
