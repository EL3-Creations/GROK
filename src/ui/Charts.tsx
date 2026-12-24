import { useEffect, useState, type ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  DscrCompare,
  EligibilitySlice,
  FailureBucketCount,
  FicoLtvPoint,
  LtvStack,
  PaymentSlice,
  ProgramLtvBar,
} from '../charts/derive';

interface Palette {
  accent: string;
  accentSoft: string;
  pass: string;
  fail: string;
  text: string;
  muted: string;
  grid: string;
  surface: string;
  border: string;
}

function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string) => styles.getPropertyValue(name).trim();
  return {
    accent: read('--accent'),
    accentSoft: read('--accent-soft-text'),
    pass: read('--pass'),
    fail: read('--fail'),
    text: read('--text'),
    muted: read('--text-muted'),
    grid: read('--border'),
    surface: read('--bg-elevated'),
    border: read('--border'),
  };
}

function usePalette(): Palette {
  const [palette, setPalette] = useState<Palette>(() =>
    typeof document === 'undefined'
      ? {
          accent: '#3b82f6',
          accentSoft: '#93c5fd',
          pass: '#34d399',
          fail: '#f87171',
          text: '#f4f7fb',
          muted: '#8b93a7',
          grid: '#262c3a',
          surface: '#171b24',
          border: '#262c3a',
        }
      : readPalette(),
  );

  useEffect(() => {
    const update = () => setPalette(readPalette());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  return palette;
}

function ChartCard({
  title,
  subtitle,
  children,
  empty,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  empty?: boolean;
}) {
  return (
    <section className="card chart-card">
      <div className="card-head">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>
      {empty ? <p className="empty chart-empty">Run a scenario check to populate this chart.</p> : children}
    </section>
  );
}

function tooltipStyle(palette: Palette) {
  return {
    background: palette.surface,
    border: `1px solid ${palette.border}`,
    borderRadius: 8,
    color: palette.text,
  };
}

export function EligibilityDonut({
  slices,
  empty,
}: {
  slices: EligibilitySlice[] | null;
  empty: boolean;
}) {
  const palette = usePalette();
  const total = slices?.reduce((sum, slice) => sum + slice.value, 0) ?? 0;
  const eligible = slices?.find((slice) => slice.name === 'Eligible')?.value ?? 0;
  const notEligible = slices?.find((slice) => slice.name === 'Not eligible')?.value ?? 0;
  return (
    <ChartCard title="Eligibility mix" subtitle="Eligible vs not eligible programs" empty={empty}>
      <div className="donut-wrap compact">
        <ResponsiveContainer width="100%" height={168}>
          <PieChart>
            <Pie
              data={slices ?? []}
              dataKey="value"
              nameKey="name"
              innerRadius={62}
              outerRadius={86}
              paddingAngle={2}
            >
              <Cell fill={palette.pass} />
              <Cell fill={palette.fail} />
            </Pie>
            <Tooltip contentStyle={tooltipStyle(palette)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <strong>{eligible}</strong>
          <span>of {total}</span>
        </div>
      </div>
      <ul className="chart-legend">
        <li>
          <span className="swatch pass" />
          Eligible {eligible}
        </li>
        <li>
          <span className="swatch fail" />
          Not eligible {notEligible}
        </li>
      </ul>
    </ChartCard>
  );
}

export function ProgramLtvChart({
  bars,
  empty,
  onSelect,
}: {
  bars: ProgramLtvBar[] | null;
  empty: boolean;
  onSelect: (programId: string) => void;
}) {
  const palette = usePalette();
  const data = (bars ?? []).map((bar) => ({
    ...bar,
    chartValue: bar.maxLtv ?? 8,
    valueLabel: bar.maxLtv == null ? 'n/a' : `${bar.maxLtv}%`,
  }));
  const scenarioLtv = bars?.[0]?.scenarioLtv ?? 0;
  return (
    <ChartCard
      title="Max LTV by program"
      subtitle="Green bars meet the scenario LTV. Red bars are short. Gray stubs are n/a for this scenario."
      empty={empty}
    >
      <ResponsiveContainer width="100%" height={Math.max(320, data.length * 34)}>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 42 }}>
          <CartesianGrid stroke={palette.grid} horizontal={false} />
          <XAxis type="number" domain={[0, 100]} stroke={palette.muted} />
          <YAxis type="category" dataKey="label" width={188} stroke={palette.muted} tick={{ fontSize: 11 }} />
          <Tooltip
            contentStyle={tooltipStyle(palette)}
            formatter={(_value, _name, item) => {
              const row = item?.payload as { maxLtv?: number | null } | undefined;
              return [row?.maxLtv == null ? 'n/a' : `${row.maxLtv}%`, 'Max LTV'];
            }}
          />
          <ReferenceLine x={scenarioLtv} stroke={palette.accent} strokeDasharray="4 4" />
          <Bar
            dataKey="chartValue"
            radius={[0, 6, 6, 0]}
            cursor="pointer"
            onClick={(entry) => {
              const programId = (entry as { programId?: string }).programId;
              if (programId) onSelect(programId);
            }}
          >
            {data.map((bar) => (
              <Cell
                key={bar.programId}
                fill={bar.maxLtv == null ? palette.muted : bar.headroom ? palette.pass : palette.fail}
              />
            ))}
            <LabelList dataKey="valueLabel" position="right" fill={palette.text} fontSize={11} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function FailureReasonChart({
  counts,
  empty,
}: {
  counts: FailureBucketCount[] | null;
  empty: boolean;
}) {
  const palette = usePalette();
  return (
    <ChartCard title="Failure reasons" subtitle="Failed rules across programs, grouped by type" empty={empty}>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={counts ?? []} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid stroke={palette.grid} horizontal={false} />
          <XAxis type="number" allowDecimals={false} stroke={palette.muted} />
          <YAxis type="category" dataKey="bucket" width={108} stroke={palette.muted} tick={{ fontSize: 12 }} />
          <Tooltip contentStyle={tooltipStyle(palette)} />
          <Bar dataKey="count" fill={palette.accent} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function FicoLtvChart({
  points,
  scenarioFico,
  empty,
}: {
  points: FicoLtvPoint[] | null;
  scenarioFico: number;
  empty: boolean;
}) {
  const palette = usePalette();
  const data = (points ?? []).map((point) => ({
    ...point,
    maxLtv: point.maxLtv ?? 0,
  }));
  return (
    <ChartCard
      title="What-if: max LTV vs FICO"
      subtitle="Best eligible program at each FICO, holding the rest of this scenario constant."
      empty={empty}
    >
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="ltvFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.accent} stopOpacity={0.45} />
              <stop offset="100%" stopColor={palette.accent} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={palette.grid} vertical={false} />
          <XAxis dataKey="fico" stroke={palette.muted} />
          <YAxis domain={[0, 100]} stroke={palette.muted} />
          <Tooltip contentStyle={tooltipStyle(palette)} />
          <ReferenceLine x={scenarioFico} stroke={palette.accentSoft} strokeDasharray="4 4" />
          <Area
            type="monotone"
            dataKey="maxLtv"
            stroke={palette.accent}
            fill="url(#ltvFill)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function DscrCompareChart({ data }: { data: DscrCompare }) {
  const palette = usePalette();
  const rows = [
    { name: 'Gross rent', value: data.grossRent },
    { name: 'PITIA', value: data.pitia },
  ];
  const ratioRows = [{ name: 'DSCR', value: data.ratio }];
  return (
    <ChartCard
      title="DSCR comparison"
      subtitle={`Ratio ${data.ratio.toFixed(2)}. Dashed lines mark the 1.00 and 0.75 thresholds.`}
    >
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={rows}>
          <CartesianGrid stroke={palette.grid} vertical={false} />
          <XAxis dataKey="name" stroke={palette.muted} />
          <YAxis stroke={palette.muted} />
          <Tooltip contentStyle={tooltipStyle(palette)} />
          <Bar dataKey="value" fill={palette.accent} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <ResponsiveContainer width="100%" height={140}>
        <BarChart data={ratioRows}>
          <CartesianGrid stroke={palette.grid} vertical={false} />
          <XAxis dataKey="name" stroke={palette.muted} />
          <YAxis domain={[0, 1.6]} ticks={[0, 0.75, 1, 1.5]} stroke={palette.muted} />
          <Tooltip contentStyle={tooltipStyle(palette)} />
          <ReferenceLine y={1} stroke={palette.pass} strokeDasharray="4 4" />
          <ReferenceLine y={0.75} stroke={palette.fail} strokeDasharray="4 4" />
          <Bar dataKey="value" fill={data.ratio >= 1 ? palette.pass : palette.fail} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <p className="hint">
        Thresholds: 1.00 {data.ratio >= 1 ? 'met' : 'short'} · 0.75 {data.ratio >= 0.75 ? 'met' : 'short'}
      </p>
    </ChartCard>
  );
}

export function PaymentDonut({ slices }: { slices: PaymentSlice[] }) {
  const palette = usePalette();
  const colors = [palette.accent, palette.accentSoft, palette.pass, palette.fail];
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  return (
    <ChartCard title="Payment breakdown" subtitle="Principal and interest, taxes, insurance, and HOA">
      <div className="donut-wrap">
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie data={slices} dataKey="value" nameKey="name" innerRadius={62} outerRadius={86} paddingAngle={2}>
              {slices.map((slice, index) => (
                <Cell key={slice.name} fill={colors[index % colors.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle(palette)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <strong>{Math.round(total).toLocaleString('en-US')}</strong>
          <span>PITIA</span>
        </div>
      </div>
    </ChartCard>
  );
}

export function LtvStackChart({ stack }: { stack: LtvStack }) {
  const palette = usePalette();
  const data = [
    {
      name: 'Value',
      firstLien: stack.firstLien,
      secondLien: stack.secondLien,
      equity: stack.equity,
    },
  ];
  return (
    <ChartCard
      title="LTV / CLTV stack"
      subtitle={`LTV ${stack.ltv}% · CLTV ${stack.cltv}% of property value`}
    >
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} layout="vertical">
          <CartesianGrid stroke={palette.grid} horizontal={false} />
          <XAxis type="number" stroke={palette.muted} />
          <YAxis type="category" dataKey="name" stroke={palette.muted} />
          <Tooltip contentStyle={tooltipStyle(palette)} />
          <Bar dataKey="firstLien" stackId="value" fill={palette.accent} radius={[6, 0, 0, 6]} />
          <Bar dataKey="secondLien" stackId="value" fill={palette.accentSoft} />
          <Bar dataKey="equity" stackId="value" fill={palette.pass} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
