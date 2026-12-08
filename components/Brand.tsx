// Original BREEZE identity: a graphite tile with three ice-blue airflow lines
// that taper toward a thermal boundary. Not derived from any third-party mark.

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" width={size} height={size} className="brand-mark">
      <rect width="32" height="32" rx="7" fill="#111827" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="6.5" fill="none" stroke="#9CA3AF" strokeOpacity="0.35" />
      <path d="M7 11.5h14.5a3 3 0 0 0 0-6" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M7 16.5h18" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M7 21.5h11.5a3 3 0 0 1 0 6" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
