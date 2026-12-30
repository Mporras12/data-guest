import type { ReactNode } from 'react';
import type { EquipKind } from '../data/equipment';

// Ilustraciones técnicas en vista frontal (line-art), viewBox 160×100.

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const cabinetLineup = (n: number, breakers: boolean) => {
  const cw = 132 / n;
  return range(n).map((i) => {
    const x = 14 + i * cw;
    return (
      <g key={i}>
        <rect x={x} y={14} width={cw} height={72} />
        {breakers ? (
          range(3).map((k) => <rect key={k} x={x + 6} y={22 + k * 18} width={cw - 12} height={12} />)
        ) : (
          <>
            <rect x={x + 6} y={22} width={cw - 12} height={16} />
            <line x1={x + cw - 8} y1={50} x2={x + cw - 8} y2={64} />
            <circle cx={x + 10} cy={76} r={2.5} />
            <circle cx={x + 18} cy={76} r={2.5} />
          </>
        )}
      </g>
    );
  });
};

const SHAPES: Record<EquipKind, ReactNode> = {
  transformer: (
    <>
      <rect x={50} y={30} width={60} height={55} rx={3} />
      {range(4).map((i) => (
        <g key={i}>
          <line x1={38 + i * 3} y1={36} x2={38 + i * 3} y2={80} />
          <line x1={113 + i * 3} y1={36} x2={113 + i * 3} y2={80} />
        </g>
      ))}
      {[65, 80, 95].map((x) => (
        <g key={x}>
          <line x1={x} y1={30} x2={x} y2={18} />
          <circle cx={x} cy={14} r={3.5} />
        </g>
      ))}
      <path d="M62 52 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6" />
      <line x1={40} y1={90} x2={120} y2={90} />
    </>
  ),
  generator: (
    <>
      <rect x={12} y={32} width={136} height={48} rx={4} />
      <rect x={10} y={80} width={140} height={7} />
      <rect x={28} y={40} width={30} height={34} />
      <rect x={64} y={40} width={30} height={34} />
      {range(6).map((i) => (
        <line key={i} x1={112 + i * 5} y1={38} x2={112 + i * 5} y2={74} />
      ))}
      <path d="M40 32 V18 H52" />
      <rect x={52} y={13} width={10} height={9} />
    </>
  ),
  fuel_tank: (
    <>
      <rect x={20} y={32} width={120} height={42} rx={21} />
      <line x1={40} y1={74} x2={34} y2={90} />
      <line x1={120} y1={74} x2={126} y2={90} />
      <line x1={26} y1={90} x2={134} y2={90} />
      <path d="M80 32 V20 H94" />
      <line x1={30} y1={56} x2={130} y2={56} strokeDasharray="4 4" />
    </>
  ),
  switchgear: <>{cabinetLineup(5, false)}</>,
  msb: <>{cabinetLineup(4, true)}</>,
  ats: (
    <>
      <rect x={45} y={10} width={70} height={80} rx={2} />
      <text x={58} y={24} fontSize={8} fill="currentColor" stroke="none">N</text>
      <text x={96} y={24} fontSize={8} fill="currentColor" stroke="none">E</text>
      <line x1={60} y1={28} x2={60} y2={42} />
      <line x1={100} y1={28} x2={100} y2={42} />
      <circle cx={60} cy={44} r={2} />
      <circle cx={100} cy={44} r={2} />
      <line x1={80} y1={64} x2={62} y2={46} />
      <circle cx={80} cy={64} r={2.5} />
      <line x1={80} y1={66} x2={80} y2={82} />
      <path d="M88 52 a12 12 0 0 1 8 -6" />
    </>
  ),
  ups: (
    <>
      <rect x={30} y={10} width={48} height={80} />
      <rect x={82} y={10} width={48} height={80} />
      <rect x={38} y={18} width={32} height={18} />
      <path d="M42 30 l5 -6 l5 6 l5 -6 l5 6" />
      {range(4).map((i) => (
        <line key={i} x1={40} y1={48 + i * 8} x2={68} y2={48 + i * 8} />
      ))}
      {range(6).map((i) => (
        <line key={i} x1={90} y1={22 + i * 10} x2={122} y2={22 + i * 10} />
      ))}
      <circle cx={42} cy={84} r={2} />
    </>
  ),
  battery: (
    <>
      <rect x={10} y={8} width={140} height={84} />
      <line x1={10} y1={36} x2={150} y2={36} />
      <line x1={10} y1={64} x2={150} y2={64} />
      {range(3).map((row) =>
        range(5).map((c) => (
          <g key={`${row}-${c}`}>
            <rect x={18 + c * 26} y={14 + row * 28} width={20} height={18} />
            <line x1={22 + c * 26} y1={12 + row * 28} x2={22 + c * 26} y2={14 + row * 28} />
            <line x1={34 + c * 26} y1={12 + row * 28} x2={34 + c * 26} y2={14 + row * 28} />
          </g>
        )),
      )}
    </>
  ),
  bypass: (
    <>
      <rect x={40} y={10} width={80} height={80} />
      {range(3).map((i) => (
        <g key={i}>
          <rect x={50 + i * 22} y={26} width={16} height={28} />
          <line x1={58 + i * 22} y1={30} x2={58 + i * 22} y2={42} />
        </g>
      ))}
      <circle cx={80} cy={72} r={6} />
      <line x1={80} y1={72} x2={80} y2={80} />
    </>
  ),
  pdu: (
    <>
      <rect x={28} y={10} width={104} height={80} />
      <line x1={80} y1={10} x2={80} y2={90} />
      <circle cx={48} cy={50} r={11} />
      <circle cx={60} cy={50} r={11} />
      {range(6).map((i) => (
        <g key={i}>
          <rect x={88} y={18 + i * 11} width={14} height={7} />
          <rect x={108} y={18 + i * 11} width={14} height={7} />
        </g>
      ))}
    </>
  ),
  sts: (
    <>
      <rect x={40} y={10} width={80} height={80} />
      <text x={52} y={22} fontSize={8} fill="currentColor" stroke="none">A</text>
      <text x={102} y={22} fontSize={8} fill="currentColor" stroke="none">B</text>
      <path d="M56 26 V44 L80 56" />
      <path d="M104 26 V44 L80 56" />
      <path d="M72 56 h16 l-8 10 z" />
      <line x1={72} y1={66} x2={88} y2={66} />
      <line x1={80} y1={66} x2={80} y2={82} />
    </>
  ),
  busway: (
    <>
      <rect x={6} y={18} width={148} height={12} />
      {[22, 66, 110].map((x) => (
        <g key={x}>
          <rect x={x} y={30} width={26} height={18} />
          <line x1={x + 13} y1={48} x2={x + 13} y2={74} />
          <rect x={x - 2} y={74} width={30} height={20} />
        </g>
      ))}
    </>
  ),
  rpp: (
    <>
      <rect x={52} y={6} width={56} height={88} />
      {range(8).map((i) => (
        <g key={i}>
          <rect x={60} y={14 + i * 9} width={16} height={5} />
          <rect x={84} y={14 + i * 9} width={16} height={5} />
        </g>
      ))}
    </>
  ),
  chiller: (
    <>
      <rect x={10} y={42} width={140} height={44} />
      <rect x={16} y={48} width={128} height={15} rx={7.5} />
      <rect x={16} y={66} width={128} height={15} rx={7.5} />
      <rect x={52} y={20} width={44} height={22} />
      <path d="M20 48 V30 H40" />
      <path d="M140 48 V30 H120" />
      <line x1={6} y1={90} x2={154} y2={90} />
    </>
  ),
  tower: (
    <>
      <path d="M30 90 L44 30 H116 L130 90 Z" />
      <rect x={58} y={14} width={44} height={16} />
      <line x1={64} y1={10} x2={96} y2={10} />
      {range(5).map((i) => (
        <line key={i} x1={40 + i * 2} y1={56 + i * 7} x2={120 - i * 2} y2={56 + i * 7} />
      ))}
    </>
  ),
  pump: (
    <>
      <rect x={16} y={40} width={58} height={30} rx={3} />
      {range(5).map((i) => (
        <line key={i} x1={24 + i * 10} y1={40} x2={24 + i * 10} y2={70} />
      ))}
      <rect x={74} y={50} width={10} height={10} />
      <circle cx={106} cy={55} r={20} />
      <circle cx={106} cy={55} r={6} />
      <path d="M116 38 V16 H136" />
      <rect x={10} y={78} width={130} height={8} />
    </>
  ),
  crah: (
    <>
      <rect x={45} y={6} width={70} height={88} />
      {range(5).map((i) => (
        <line key={i} x1={52} y1={14 + i * 6} x2={108} y2={14 + i * 6} />
      ))}
      <circle cx={64} cy={72} r={11} />
      <circle cx={96} cy={72} r={11} />
      <path d="M56 72 h16 M64 64 v16 M88 72 h16 M96 64 v16" />
    </>
  ),
  inrow: (
    <>
      <rect x={14} y={6} width={40} height={88} />
      <rect x={106} y={6} width={40} height={88} />
      <rect x={60} y={6} width={40} height={88} />
      {range(10).map((i) => (
        <line key={i} x1={66} y1={14 + i * 5} x2={94} y2={14 + i * 5} />
      ))}
      <circle cx={80} cy={78} r={9} />
      {range(8).map((i) => (
        <g key={i}>
          <line x1={20} y1={14 + i * 10} x2={48} y2={14 + i * 10} />
          <line x1={112} y1={14 + i * 10} x2={140} y2={14 + i * 10} />
        </g>
      ))}
    </>
  ),
  containment: (
    <>
      <rect x={10} y={24} width={36} height={70} />
      <rect x={114} y={24} width={36} height={70} />
      <path d="M10 24 L46 14 H114 L150 24" />
      <rect x={58} y={30} width={44} height={64} strokeDasharray="4 3" />
      <line x1={80} y1={30} x2={80} y2={94} />
      <path d="M70 60 l-6 4 l6 4 M90 60 l6 4 l-6 4" />
    </>
  ),
  suppression: (
    <>
      <line x1={24} y1={18} x2={136} y2={18} />
      {[34, 70, 106].map((x) => (
        <g key={x}>
          <rect x={x} y={34} width={24} height={58} rx={10} />
          <rect x={x + 7} y={24} width={10} height={10} />
          <line x1={x + 12} y1={24} x2={x + 12} y2={18} />
        </g>
      ))}
      <path d="M136 18 V8" />
    </>
  ),
  rack: (
    <>
      <rect x={55} y={6} width={50} height={88} />
      {range(10).map((i) => (
        <line key={i} x1={61} y1={14 + i * 8} x2={99} y2={14 + i * 8} />
      ))}
    </>
  ),
  water_tank: (
    <>
      <ellipse cx={80} cy={22} rx={46} ry={10} />
      <path d="M34 22 V82 a46 10 0 0 0 92 0 V22" />
      <path d="M34 46 q11 7 23 0 t23 0 t23 0 t23 0" />
      <path d="M126 76 H146" />
    </>
  ),
  telecom: (
    <>
      <rect x={34} y={6} width={40} height={88} />
      <rect x={86} y={6} width={40} height={88} />
      {range(5).map((i) => (
        <g key={i}>
          <rect x={40} y={14 + i * 15} width={28} height={8} />
          <rect x={92} y={14 + i * 15} width={28} height={8} />
          <path d={`M68 ${18 + i * 15} C78 ${26 + i * 15} 82 ${26 + i * 15} 92 ${18 + i * 15}`} />
        </g>
      ))}
    </>
  ),
  elevator: (
    <>
      <rect x={46} y={8} width={68} height={86} />
      <line x1={80} y1={22} x2={80} y2={94} />
      <line x1={46} y1={22} x2={114} y2={22} />
      <path d="M74 17 l3 -4 l3 4 M84 13 l3 4 l3 -4" />
    </>
  ),
  facp: (
    <>
      <rect x={42} y={8} width={76} height={84} rx={3} />
      <rect x={52} y={18} width={56} height={20} />
      <circle cx={60} cy={50} r={4} />
      <circle cx={80} cy={50} r={4} />
      <circle cx={100} cy={50} r={4} />
      <path d="M80 62 q-12 12 0 22 q12 -10 0 -22" />
    </>
  ),
  vesda: (
    <>
      <path d="M10 14 H120 V40" />
      {[24, 48, 72, 96].map((x) => (
        <g key={x}>
          <circle cx={x} cy={14} r={3} />
          <path d={`M${x} 34 V22`} strokeDasharray="3 3" />
        </g>
      ))}
      <rect x={92} y={40} width={56} height={48} rx={4} />
      <circle cx={110} cy={62} r={10} />
      {range(4).map((i) => (
        <line key={i} x1={130} y1={50 + i * 9} x2={140} y2={50 + i * 9} />
      ))}
    </>
  ),
  smoke: (
    <>
      <line x1={20} y1={18} x2={140} y2={18} />
      <path d="M52 18 V28 H108 V18" />
      <path d="M46 28 H114 L104 46 H56 Z" />
      <path d="M60 88 q-8 -10 0 -18 t0 -14 M80 88 q-8 -10 0 -18 t0 -14 M100 88 q-8 -10 0 -18 t0 -14" />
    </>
  ),
  heat: (
    <>
      <line x1={20} y1={14} x2={140} y2={14} />
      <path d="M52 14 V24 H108 V14" />
      <path d="M46 24 H114 L104 40 H56 Z" />
      <circle cx={80} cy={46} r={6} />
      <path d="M80 60 q-16 16 0 32 q16 -16 0 -32" />
    </>
  ),
  temp: (
    <>
      <rect x={24} y={6} width={50} height={88} />
      {[20, 50, 80].map((y) => (
        <g key={y}>
          <circle cx={74} cy={y} r={5} />
          <path d={`M112 ${y} H88 M94 ${y - 5} L88 ${y} L94 ${y + 5}`} />
        </g>
      ))}
      <path d="M128 60 V22 a6 6 0 0 1 12 0 V60 a11 11 0 1 1 -12 0" />
    </>
  ),
  leak: (
    <>
      <path d="M10 26 H92 V40" />
      <path d="M10 14 H104 V40" />
      <path d="M98 48 q-10 14 0 20 q10 -6 0 -20" />
      <path d="M14 82 q12 -8 24 0 t24 0 t24 0 t24 0 t24 0" />
      <line x1={10} y1={92} x2={150} y2={92} strokeDasharray="8 4" />
    </>
  ),
  h2: (
    <>
      <rect x={50} y={20} width={60} height={60} rx={6} />
      <text x={62} y={58} fontSize={24} fontWeight={700} fill="currentColor" stroke="none">H₂</text>
      <circle cx={30} cy={70} r={5} />
      <circle cx={24} cy={46} r={7} />
      <circle cx={34} cy={24} r={5} />
      <circle cx={130} cy={66} r={6} />
      <circle cx={136} cy={34} r={8} />
    </>
  ),
  camera: (
    <>
      <path d="M30 34 L112 22 L118 48 L36 60 Z" />
      <circle cx={122} cy={34} r={9} />
      <path d="M62 56 V76 H34" />
      <line x1={34} y1={62} x2={34} y2={92} />
      <path d="M136 26 L152 16 M138 38 L154 40" />
    </>
  ),
  reader: (
    <>
      <rect x={24} y={8} width={50} height={86} />
      <circle cx={66} cy={52} r={3} />
      <rect x={96} y={26} width={34} height={52} rx={4} />
      <circle cx={113} cy={36} r={3} />
      {range(9).map((i) => (
        <circle key={i} cx={105 + (i % 3) * 8} cy={50 + Math.floor(i / 3) * 9} r={1.5} />
      ))}
    </>
  ),
  console: (
    <>
      {[24, 62, 100].map((x) => (
        <g key={x}>
          <rect x={x} y={16} width={36} height={24} />
          <line x1={x + 18} y1={40} x2={x + 18} y2={50} />
        </g>
      ))}
      <path d="M12 50 H148 L140 64 H20 Z" />
      <line x1={30} y1={64} x2={30} y2={90} />
      <line x1={130} y1={64} x2={130} y2={90} />
    </>
  ),
};

export default function EquipmentIcon({ kind, className }: { kind: EquipKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 160 100"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {SHAPES[kind]}
    </svg>
  );
}
