import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { naira } from "@/lib/format";

const NAVY = "#12355b";
const GOLD = "#c9a227";
const GREEN = "#1f8a5f";
const ORANGE = "#e08a1e";
const RED = "#d13b3b";

export function MoneyBars({ data }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8ecf1" />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
        <Tooltip formatter={(v) => naira(v)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Bar dataKey="received" name="Received" fill={GREEN} radius={[6, 6, 0, 0]} />
        <Bar dataKey="expected" name="Expected" fill={GOLD} radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SimpleDonut({ data, colors = [NAVY, GOLD, GREEN, ORANGE, RED] }) {
  const total = data.reduce((s, d) => s + (Number(d.value) || 0), 0);
  if (!total) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No data for this period yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={230}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
          {data.map((entry, i) => (
            <Cell key={entry.name} fill={colors[i % colors.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v) => naira(v)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function SimpleBars({ data, dataKey = "value", color = NAVY, money = true }) {
  if (!data.length) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No data for this period yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={Math.max(200, data.length * 42)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e8ecf1" />
        <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} tickFormatter={(v) => (money ? `${Math.round(v / 1000)}k` : v)} />
        <YAxis type="category" dataKey="name" width={96} tick={{ fontSize: 11, fill: "#334155" }} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => (money ? naira(v) : v)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
        <Bar dataKey={dataKey} fill={color} radius={[0, 6, 6, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}