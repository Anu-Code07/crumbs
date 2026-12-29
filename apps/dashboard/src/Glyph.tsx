const paths = {
  up: 'M9 15V3M4 8l5-5 5 5',
  down: 'M9 3v12M4 10l5 5 5-5',
  remove: 'M4 4l10 10M14 4L4 14',
} as const;

export function Glyph({ name }: { name: keyof typeof paths }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d={paths[name]}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
