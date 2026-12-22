interface AvorriaWordmarkProps {
  showDescriptor?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Geometric AVORRIA wordmark reproducing the approved vehicle livery lettering:
 * crossbar-free geometric 'A's, balanced uppercase letterforms, and clean spacing.
 */
export function AvorriaWordmark({
  showDescriptor = false,
  size = "md",
  className = "",
}: AvorriaWordmarkProps) {
  const heightClass =
    size === "sm" ? "h-4" : size === "lg" ? "h-8 sm:h-10" : "h-[18px]";

  return (
    <span className={`inline-flex flex-col ${className}`}>
      <svg
        viewBox="0 0 368 42"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${heightClass} w-auto text-[#F4F4F0]`}
        role="img"
        aria-label="AVORRIA"
      >
        {/* A (crossbar-free geometric apex) */}
        <path
          d="M4 39L20.5 3H27.5L44 39H36.6L24 10.8L11.4 39H4Z"
          fill="currentColor"
        />
        {/* V */}
        <path
          d="M52 3H59.4L72 31.2L84.6 3H92L75.5 39H68.5L52 3Z"
          fill="currentColor"
        />
        {/* O */}
        <path
          d="M123 2.5C134.6 2.5 143.2 10.4 143.2 21C143.2 31.6 134.6 39.5 123 39.5C111.4 39.5 102.8 31.6 102.8 21C102.8 10.4 111.4 2.5 123 2.5ZM123 8.8C115.2 8.8 109.8 14 109.8 21C109.8 28 115.2 33.2 123 33.2C130.8 33.2 136.2 28 136.2 21C136.2 14 130.8 8.8 123 8.8Z"
          fill="currentColor"
        />
        {/* R */}
        <path
          d="M159 3H180.5C189.2 3 194.8 7.5 194.8 14.8C194.8 20.4 191.2 24.4 185.2 25.8L196 39H187.5L177.5 26.5H165.8V39H159V3ZM165.8 9V20.6H179.8C184.8 20.6 187.8 18.4 187.8 14.8C187.8 11.2 184.8 9 179.8 9H165.8Z"
          fill="currentColor"
        />
        {/* R */}
        <path
          d="M212 3H233.5C242.2 3 247.8 7.5 247.8 14.8C247.8 20.4 244.2 24.4 238.2 25.8L249 39H240.5L230.5 26.5H218.8V39H212V3ZM218.8 9V20.6H232.8C237.8 20.6 240.8 18.4 240.8 14.8C240.8 11.2 237.8 9 232.8 9H218.8Z"
          fill="currentColor"
        />
        {/* I */}
        <path d="M266 3H273V39H266V3Z" fill="currentColor" />
        {/* A (crossbar-free geometric apex) */}
        <path
          d="M289 39L305.5 3H312.5L329 39H321.6L309 10.8L296.4 39H289Z"
          fill="currentColor"
        />
      </svg>
      {showDescriptor && (
        <span className="mt-1.5 font-mono text-[10px] tracking-[0.28em] uppercase text-[#A7AAA5]">
          PERFORMANCE ENGINEERING
        </span>
      )}
    </span>
  );
}
