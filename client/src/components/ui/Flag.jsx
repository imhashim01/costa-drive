// Small inline SVG flags for the language selector (emoji flags don't render on Windows).
const stripes = (colors, vertical = false) =>
  colors.map((c, i) =>
    vertical ? <rect key={i} x={(i * 30) / colors.length} y="0" width={30 / colors.length} height="20" fill={c} /> : <rect key={i} x="0" y={(i * 20) / colors.length} width="30" height={20 / colors.length} fill={c} />,
  );

const star = (cx, cy, r, rot = 0) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = ((i * 36 + rot - 90) * Math.PI) / 180;
    const d = i % 2 ? r * 0.382 : r;
    return `${(cx + d * Math.cos(a)).toFixed(2)},${(cy + d * Math.sin(a)).toFixed(2)}`;
  });
  return <polygon key={`${cx}-${cy}`} points={pts.join(' ')} fill="#FFDE00" />;
};

const FLAGS = {
  es: (
    <>
      <rect width="30" height="20" fill="#AA151B" />
      <rect y="5" width="30" height="10" fill="#F1BF00" />
    </>
  ),
  ca: (
    <>
      <rect width="30" height="20" fill="#FCDD09" />
      {[2.2, 6.6, 11, 15.4].map((y) => <rect key={y} y={y} width="30" height="2.2" fill="#DA121A" />)}
    </>
  ),
  en: (
    <>
      <rect width="30" height="20" fill="#012169" />
      <path d="M0 0L30 20M30 0L0 20" stroke="#fff" strokeWidth="4" />
      <path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" strokeWidth="1.6" />
      <path d="M15 0V20M0 10H30" stroke="#fff" strokeWidth="6" />
      <path d="M15 0V20M0 10H30" stroke="#C8102E" strokeWidth="3.6" />
    </>
  ),
  fr: stripes(['#002395', '#fff', '#ED2939'], true),
  de: stripes(['#000', '#DD0000', '#FFCE00']),
  ru: stripes(['#fff', '#0039A6', '#D52B1E']),
  nl: stripes(['#AE1C28', '#fff', '#21468B']),
  zh: (
    <>
      <rect width="30" height="20" fill="#EE1C25" />
      {star(5, 5, 3)}
      {star(10, 2, 1, 23)}
      {star(12, 4, 1, 46)}
      {star(12, 7, 1, 70)}
      {star(10, 9, 1, 21)}
    </>
  ),
};

export function Flag({ code, className = 'h-3.5 w-5' }) {
  return (
    <svg viewBox="0 0 30 20" className={`shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10 ${className}`} aria-hidden="true" preserveAspectRatio="none">
      {FLAGS[code]}
    </svg>
  );
}
