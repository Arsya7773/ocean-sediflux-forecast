import { useState, useEffect } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { Card } from "../ui";

function Stat({ label, v }: { label: string; v: string | number }) {
  return (
    <div className="group relative rounded-md p-[2px] overflow-hidden transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
      <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_35%,#38bdf8_45%,#2dd4bf_55%,transparent_85%)] animate-[spin_3s_linear_infinite] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      <div className="relative z-10 bg-white rounded-[4px] border border-[#C9D6DF] px-3 py-2 h-full w-full">
        <div className="text-[10px] uppercase tracking-wider text-[#52616B] font-bold">{label}</div>
        <div className="font-mono text-[#1E2022] font-semibold">{v}</div>
      </div>
    </div>
  );
}

export default function Spectral() {
  const [spectralData, setSpectralData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:8000/api/v1/spectral")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setSpectralData(data);
        } else {
          setSpectralData([]);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("API Error:", err);
        setSpectralData([]);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      <Card title="Spectral Energy Density (STFT)" subtitle="Low Frequency vs High Frequency (U-Component) over time">
        {/* FIX ABSOLUT: Kunci tinggi dengan class h-[350px] */}
        <div className="w-full mt-4 h-[350px] relative">
          {loading ? (
             <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-[#52616B] bg-[#F0F5F9] rounded-lg animate-pulse">Memuat grafik STFT...</div>
          ) : spectralData.length === 0 ? (
             <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-red-600 bg-red-50 rounded-lg border border-red-200">
               Data Spectral kosong (Kueri Backend tidak menghasilkan apa-apa).
             </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={spectralData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorLow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1E2022" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#1E2022" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorHigh" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ea580c" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ea580c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#C9D6DF" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" stroke="#52616B" fontSize={11} interval={4} />
                <YAxis stroke="#52616B" fontSize={11} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid #C9D6DF" }} />
                <Legend verticalAlign="top" height={36}/>
                <Area type="monotone" dataKey="low_u" name="Low Freq Energy" stroke="#1E2022" strokeWidth={2} fillOpacity={1} fill="url(#colorLow)" />
                <Area type="monotone" dataKey="high_u" name="High Freq Energy" stroke="#ea580c" strokeWidth={2} fillOpacity={1} fill="url(#colorHigh)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 text-xs gap-3">
          <Stat label="Signal Source" v="STFT U-Component" />
          <Stat label="Low Freq Range" v="> 24 hours (Sub-tidal)" />
          <Stat label="High Freq Range" v="< 12 hours (Tidal)" />
        </div>
      </Card>
    </div>
  );
}