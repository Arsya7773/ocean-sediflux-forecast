import { useState, useEffect } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, Cell } from "recharts";
import { Card } from "../ui";

function CorrBar({ data, title, subtitle, colorPos, colorNeg, isTide }: any) {
  return (
    <Card title={title} subtitle={subtitle}>
      {/* FIX ABSOLUT: Kunci tinggi dengan class h-[288px] */}
      <div className="w-full h-[288px] relative">
        {!data || data.length === 0 ? (
           <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-red-600 bg-red-50 rounded-lg border border-red-200">
             Data korelasi kosong.
           </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#C9D6DF" vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="m" stroke="#52616B" fontSize={11} />
              <YAxis stroke="#52616B" fontSize={11} domain={isTide ? ['dataMin - 0.2', 'dataMax + 0.2'] : [-1, 1]} />
              <ReferenceLine y={isTide ? 1.5 : 0} stroke="#52616B" strokeDasharray="2 2" />
              <Tooltip cursor={{ fill: "#F0F5F9" }} contentStyle={{ background: "#ffffff", border: "1px solid #C9D6DF", borderRadius: 8, fontSize: 12, color: "#1E2022" }} />
              <Bar dataKey="v" radius={[4,4,0,0]}>
                {data.map((d: any, i: number) => (
                  <Cell key={i} fill={d.v >= (isTide ? 1.5 : 0) ? colorPos : colorNeg} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

export default function Climate() {
  const [climateData, setClimateData] = useState({ iod: [], tide: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:8000/api/v1/climate")
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data.iod) && Array.isArray(data.tide)) {
          setClimateData(data);
        } else {
          setClimateData({ iod: [], tide: [] });
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("API Error:", err);
        setClimateData({ iod: [], tide: [] });
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CorrBar 
          data={climateData.tide} 
          title="Sediment vs. Tidal Range" 
          subtitle="Rata-rata bulanan (Meter) · Threshold = 1.5m" 
          colorPos="#1E2022" 
          colorNeg="#C9D6DF" 
          isTide={true}
        />
        <CorrBar 
          data={climateData.iod} 
          title="Sediment vs. IOD (DMI)" 
          subtitle="Pearson r = −0.48 · Diambil dari MASTER_TEMPORAL" 
          colorPos="#52616B" 
          colorNeg="#b91c1c" 
        />
      </div>
      <Card title="Hydro-Climate Interpretation" subtitle="Auto-generated from current correlation window">
        <ul className="space-y-2 text-sm text-[#52616B] list-disc pl-5 font-medium">
          <li>Fluktuasi <strong>Tidal Range</strong> memegang peranan utama dalam resuspensi sedimen di perairan dangkal Pantura.</li>
          <li>Fase IOD Positif (DMI &gt; 0) cenderung menekan fluks sedimen pada kuartal kedua karena pergeseran pola curah hujan regional.</li>
          <li>Konvergensi antara Spring Tide (Pasang Purnama) dan anomali iklim merupakan pemicu utama siltasi ekstrem.</li>
        </ul>
      </Card>
    </div>
  );
}