import type { ReactNode } from "react";

type IconProps = { className?: string; size?: number };

function LineIcon({ className, size = 24, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** A path rising from below the horizon line and crossing it. */
export function BrandMark(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M3 14.5h7.5M16 14.5h5" />
      <path d="M6.5 20c5.5-1.5 9.5-6.5 11-15" />
      <path d="M13.8 7.6 17.5 5l2.4 3.8" />
    </LineIcon>
  );
}

export function Sunrise(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M3 17.5h18M7 21h10" />
      <path d="M7.5 17.5a4.5 4.5 0 0 1 9 0" />
      <path d="M12 6v3M4.6 10.1l1.9 1.9M19.4 10.1 17.5 12" />
    </LineIcon>
  );
}

export function Compass(props: IconProps) {
  return (
    <LineIcon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.8 8.2-2.3 5.3-5.3 2.3 2.3-5.3z" />
    </LineIcon>
  );
}

export function Route(props: IconProps) {
  return (
    <LineIcon {...props}>
      <circle cx="6" cy="18.5" r="2.5" />
      <circle cx="18" cy="5.5" r="2.5" />
      <path d="M8.5 18.5H15a3.25 3.25 0 0 0 0-6.5H9a3.25 3.25 0 0 1 0-6.5h6.5" />
    </LineIcon>
  );
}

export function Bookmark(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M6.5 5.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15L12 16.4l-5.5 4.1z" />
    </LineIcon>
  );
}

export function Menu(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M4 8h16M4 16h16" />
    </LineIcon>
  );
}

export function Close(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </LineIcon>
  );
}

export function ArrowRight(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M4.5 12h15M13.5 6l6 6-6 6" />
    </LineIcon>
  );
}
