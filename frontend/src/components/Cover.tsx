type Props = { id: number; name: string; imageUrl?: string };

// small repeatable "random" numbers, so a game always gets the same artwork
function seeded(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export default function Cover({ id, name, imageUrl }: Props) {
  // a real image always wins over the generated artwork
  if (imageUrl) {
    return <img src={imageUrl} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />;
  }

  const rnd = seeded(id + 3);
  const hue = (id * 47) % 360;
  const initials = name
    .split(" ")
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  const circles = Array.from({ length: 5 }, () => ({
    cx: rnd() * 300,
    cy: rnd() * 400,
    r: 40 + rnd() * 90,
    h: (hue + rnd() * 120) % 360,
    o: 0.15 + rnd() * 0.25,
  }));
  const stripes = Array.from({ length: 4 }, (_, i) => ({
    y: 60 + i * 90 + rnd() * 30,
    o: 0.06 + rnd() * 0.1,
  }));

  return (
    <svg viewBox="0 0 300 400" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`hsl(${hue} 75% 45%)`} />
          <stop offset="1" stopColor={`hsl(${(hue + 70) % 360} 70% 20%)`} />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#g${id})`} />
      {circles.map((c, i) => (
        <circle key={i} cx={c.cx} cy={c.cy} r={c.r} fill={`hsl(${c.h} 80% 60%)`} opacity={c.o} />
      ))}
      {stripes.map((s, i) => (
        <rect key={i} x="-20" y={s.y} width="340" height="14" fill="white" opacity={s.o} transform={`rotate(-12 150 ${s.y})`} />
      ))}
      <text x="150" y="225" textAnchor="middle" fontSize="84" fontWeight="800" fill="white" opacity="0.92" fontFamily="Inter, system-ui, sans-serif">
        {initials}
      </text>
    </svg>
  );
}