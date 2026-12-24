/** The assistant's portrait: a drawn workshop mechanic, so it's friendly without passing for a photo of a real person. */
export function Avatar({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" className={`shrink-0 rounded-full ${className}`}>
      <rect width="96" height="96" fill="#8f9a6b" />
      <path d="M0 0h96v40C70 52 30 24 0 46Z" fill="#a3ad80" />
      {/* Shirt and apron */}
      <path d="M8 100c1-19 13-27 28-30h24c15 3 27 11 28 30Z" fill="#e9e4d8" />
      <path d="M27 100V78l9-8 12 9 12-9 9 8v22Z" fill="#343c2a" />
      <path d="M36 70l-4-1-6 10 2 1ZM60 70l4-1 6 10-2 1Z" fill="#343c2a" />
      <path d="M40 88h16" stroke="#8f9a6b" strokeWidth="2" strokeLinecap="round" />
      {/* Neck */}
      <path d="M40 58h16v11c0 5-4 8-8 8s-8-3-8-8Z" fill="#c98f6b" />
      <path d="M40 63c5 4 11 4 16 0v4c-5 4-11 4-16 0Z" fill="#b57c59" />
      {/* Hair behind, ears, face */}
      <path d="M27 44c-3-19 7-31 21-31s24 12 21 31l-3 9H30Z" fill="#4a3021" />
      <circle cx="30.5" cy="47" r="4.2" fill="#d59c78" />
      <circle cx="65.500" cy="47" r="4.2" fill="#d59c78" />
      <path d="M31 38c0-10 7-15 17-15s17 5 17 15v9c0 11-8 18-17 18s-17-7-17-18Z" fill="#e0a985" />
      {/* Fringe */}
      <path d="M30 42c1-8 5-11 11-12 8-1 14-1 20-5 4 4 5 10 5 17 3-14-3-27-18-27S26 27 30 42Z" fill="#5b3c29" />
      {/* Brows, eyes, nose, smile */}
      <path d="M37 40.500c2-1.600 4.500-1.600 6.500-.5M52.500 40c2-1.100 4.500-1.100 6.500.5" stroke="#4a3021" strokeWidth="1.800" strokeLinecap="round" fill="none" />
      <circle cx="40.500" cy="45.500" r="2" fill="#2a211c" />
      <circle cx="55.500" cy="45.500" r="2" fill="#2a211c" />
      <path d="M48 46.500v4.500c0 .8-.8 1-1.600 1" stroke="#b57c59" strokeWidth="1.600" strokeLinecap="round" fill="none" />
      <path d="M41 55.500c4 4.500 10 4.500 14 0" stroke="#7e3f30" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="36.500" cy="52" r="2.600" fill="#d98f72" opacity=".55" />
      <circle cx="59.500" cy="52" r="2.600" fill="#d98f72" opacity=".55" />
    </svg>
  );
}
