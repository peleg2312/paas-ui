type OmpLogoProps = {
  className?: string;
};

/** Rendered by the shared LLMProviderLogo when the provider is omp (Oh My Pi). */
const OmpLogo = ({ className = 'w-5 h-5' }: OmpLogoProps) => (
  <svg
    viewBox="0 0 24 24"
    role="img"
    aria-label="omp"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect x="2.5" y="2.5" width="19" height="19" rx="4.5" stroke="currentColor" strokeWidth="1.8" />
    {/* A hand-drawn pi glyph: crossbar plus two legs, the right one curling outward. */}
    <path
      d="M7 8.5h10M10 8.5v8M14.2 8.5v6.3c0 1 .6 1.7 1.6 1.7"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default OmpLogo;
