// Inline copy of design/logo/thalilens-icon-color.svg — kept as markup
// rather than an <img> so it sizes with a plain prop like any lucide icon.
export function Logo({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="120" height="120" rx="28" fill="#1F5C4A" />
      <circle cx="60" cy="60" r="43" fill="none" stroke="#FBF7EF" strokeWidth="3" strokeDasharray="8 5" />
      <circle cx="60" cy="60" r="34" fill="#FBF7EF" />
      <circle cx="48" cy="66" r="16" fill="#E9C9A0" />
      <circle cx="43" cy="60" r="2" fill="#C99A5E" />
      <circle cx="53" cy="71" r="1.6" fill="#C99A5E" />
      <circle cx="45" cy="73" r="1.5" fill="#C99A5E" />
      <circle cx="54" cy="60" r="1.2" fill="#C99A5E" />
      <circle cx="74" cy="48" r="10.5" fill="#D6DBD8" />
      <circle cx="74" cy="48" r="8" fill="#F2B630" />
      <circle cx="77" cy="72" r="9.5" fill="#D6DBD8" />
      <circle cx="77" cy="72" r="7" fill="#7DA35A" />
    </svg>
  );
}
