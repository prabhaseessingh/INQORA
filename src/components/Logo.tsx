export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <defs>
        <linearGradient id="mk-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#16161D" />
          <stop offset="1" stopColor="#0A0A0E" />
        </linearGradient>
        <linearGradient id="mk-cloud" x1="256" y1="0" x2="420" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F5F5F7" />
          <stop offset="1" stopColor="#8A8AF0" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="116" fill="url(#mk-bg)" />
      <rect x="1.5" y="1.5" width="509" height="509" rx="114.5" fill="none" stroke="#fff" strokeOpacity="0.1" strokeWidth="3" />
      <path d="M256 256 C 224 204, 180 184, 148 184 C 108 184, 84 216, 84 256 C 84 296, 108 328, 148 328 C 180 328, 224 308, 256 256" fill="none" stroke="#F5F5F7" strokeWidth="26" strokeLinecap="round" />
      <path d="M256 256 C 288 204, 332 184, 364 184 C 404 184, 428 216, 428 256 C 428 296, 404 328, 364 328 C 332 328, 288 308, 256 256" fill="none" stroke="url(#mk-cloud)" strokeWidth="26" strokeLinecap="round" strokeDasharray="0.1 42" />
      <circle cx="256" cy="256" r="26" fill="#8A8AF0" />
      <circle cx="256" cy="256" r="11" fill="#0A0A0E" />
    </svg>
  );
}

export function Wordmark({ size = 28 }: { size?: number }) {
  return (
    <span className="wordmark">
      <Mark size={size} />
      <span>INQORA</span>
    </span>
  );
}
