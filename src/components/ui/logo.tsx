/**
 * Original MRCLIPS logo mark (stylized "M").
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="MRCLIPS logo"
    >
      <rect width="64" height="64" rx="14" fill="#6d28d9" />
      <path
        d="M16 22h9l5 12 5-12h9l-11 21v21h-4z"
        fill="#ffffff"
      />
    </svg>
  );
}
