import { useState, useEffect } from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ReferenceLine,
} from "recharts";
import { Card, chartAxis, chartGrid } from "../ui";
import { Loader2 } from "lucide-react";

export default function TimeSeries() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:8000/api/v1/timeseries")
      .then(res => res.json())
      .then(json => {
        if (Array.isArray(json)) {
          setData(json);
        } else {
          setData([]);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("API Error:", err);
        setData([]);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        {[
          { l: "Time Resolution", v: "Daily Aggregated" },
          { l: "Filter Window", v: "7-Days Moving Avg" },
          { l: "Decomposition", v: "Additive (Raw - MA)" },
        ].map((s) => (
          <div key={s.l} className="group relative rounded-xl p-[1px] overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
            <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_35%,#C9D6DF_45%,#52616B_50%,#1E2022_55%,transparent_85%)] animate-[spin_6s_linear_infinite] opacity-20 group-hover:opacity-100 transition-all duration-500 pointer-events-none" />
            <div className="relative z-10 rounded-[11px] bg-white p-4 h-full w-full border border-[#C9D6DF]/30">
              <div className="text-[11px] uppercase tracking-widest text-[#52616B] font-bold">{s.l}</div>
              <div className="text-xl font-black mt-1 text-[#1E2022]">{s.v}</div>
            </div>
          </div>
        ))}
      </div>

      <Card title="Oceanographic Signal Decomposition" subtitle="Mengekstrak anomali SSC dari pola musiman/pasut (Real Data)">
        <div style={{ width: '100%', height: 420, minHeight: 420, position: 'relative', marginTop: 8 }}>
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 backdrop-blur-sm rounded-lg">
              <Loader2 className="h-8 w-8 animate-spin text-[#1E2022]" />
            </div>
          )}
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid stroke={chartGrid} vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="t" stroke={chartAxis} fontSize={11} interval={7} />
              <YAxis stroke={chartAxis} fontSize={11} />
              <Tooltip contentStyle={{ background: "#fff", border: "1px solid #C9D6DF", borderRadius: 8, fontSize: 12, color: "#1E2022" }} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: '10px' }} />
              <ReferenceLine y={0} stroke="#52616B" strokeDasharray="3 3" />
              
              <Line type="monotone" dataKey="raw" name="Raw SSC Signal" stroke="#C9D6DF" strokeWidth={2} dot={false} opacity={1} />
              <Line type="monotone" dataKey="ma" name="Moving Average (7D)" stroke="#1E2022" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="anomaly" name="Detrended Anomaly" stroke="#52616B" strokeWidth={2} dot={false} strokeDasharray="4 4" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}