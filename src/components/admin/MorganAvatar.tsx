/** Morgan's portrait: drawn, so nobody takes it for a photo of a real person. */
export function MorganAvatar({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" className={`shrink-0 rounded-full ${className}`}>
      <rect width="96" height="96" fill="#d9cfbb" />
      <path d="M0 58c26-10 58-8 96-22v60H0Z" fill="#cbbfa7" />
      <path d="M22 50c-3-24 9-38 26-38s29 14 26 38c-1 9-3 16-6 20H28c-3-4-5-11-6-20Z" fill="#2c2623" />
      <path d="M10 100c1-18 12-25 27-28h22c15 3 26 10 27 28Z" fill="#4d5a35" />
      <path d="M38 72l10 12 10-12-3-3H41Z" fill="#f3efe5" />
      <path d="M41 57h14v13c0 4-3 7-7 7s-7-3-7-7Z" fill="#8f5d42" />
      <path d="M41 63c4 3 10 3 14 0v4c-4 3-10 3-14 0Z" fill="#7b4e36" />
      <path d="M32 40c0-11 7-16 16-16s16 5 16 16v7c0 11-7 18-16 18s-16-7-16-18Z" fill="#a87152" />
      <path d="M31 43c0-14 8-20 18-20 9 0 16 6 16 19-5-3-9-8-11-13-5 7-13 11-23 14Z" fill="#38302b" />
      <g fill="none" stroke="#2c2623" strokeWidth="1.800">
        <circle cx="40.500" cy="46" r="5.200" />
        <circle cx="55.500" cy="46" r="5.200" />
        <path d="M45.700 45.500c1.500-1 3-1 4.600 0" />
      </g>
      <circle cx="40.500" cy="46.200" r="1.800" fill="#201a17" />
      <circle cx="55.500" cy="46.200" r="1.800" fill="#201a17" />
      <path d="M42 56.500c3.500 3.500 8.500 3.500 12 0" stroke="#5f2f22" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
