import { useState, useEffect, useMemo } from "react";
import { ResponsiveContainer, ComposedChart, Line, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { AlertTriangle, ShieldCheck, Anchor, Ship, Radar, Loader2, Target, BarChart2, Activity, CheckCircle } from "lucide-react";
import { Card } from "../ui";

export default function Forecasting() {
  const [horizon, setHorizon] = useState<"H+1" | "H+7" | "H+30" | "H+90">("H+1");
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchForecast = async () => {
      setLoading(true);
      const days = parseInt(horizon.replace("H+", ""));
      const lat = -6.11977;
      const lon = 106.81193;

      try {
        const response = await fetch(`http://localhost:8000/api/v1/forecast?lat=${lat}&lon=${lon}&horizon=${days}`);
        if (!response.ok) throw new Error("Data not found");
        
        const result = await response.json();
        const formattedData = result.data.map((row: any) => ({
          d: row.date.substring(5, 10),
          historical: row.actual,
          forecast: row.forecast,
          upper: row.forecast ? row.forecast + (days * 0.5) : null,
          lower: row.forecast ? row.forecast - (days * 0.5) : null,
        }));
        setChartData(formattedData);
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchForecast();
  }, [horizon]);

  const metrics = useMemo(() => {
    if (!chartData || chartData.length === 0) return { mae: "0.00", rmse: "0.00", r2: "0.000", count: 0, maxPred: 0 };
    
    const validData = chartData.filter(d => d.historical != null && d.forecast != null);
    const maxPred = Math.max(...chartData.map(d => d.forecast || 0));

    if (validData.length === 0) return { mae: "0.00", rmse: "0.00", r2: "0.000", count: 0, maxPred };

    const meanActual = validData.reduce((acc, d) => acc + d.historical, 0) / validData.length;
    let ssRes = 0; let ssTot = 0; let sumErr = 0; let sumSqErr = 0;

    validData.forEach(d => {
      const err = d.historical - d.forecast;
      sumErr += Math.abs(err);
      sumSqErr += err * err;
      ssRes += err * err;
      ssTot += Math.pow(d.historical - meanActual, 2);
    });

    return {
      mae: (sumErr / validData.length).toFixed(2),
      rmse: Math.sqrt(sumSqErr / validData.length).toFixed(2),
      r2: Math.max(0, ssTot === 0 ? 0 : 1 - (ssRes / ssTot)).toFixed(3),
      count: validData.length,
      maxPred: maxPred
    };
  }, [chartData]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4 bg-white p-2 rounded-xl border border-[#C9D6DF] w-fit shadow-sm">
        {["H+1", "H+7", "H+30", "H+90"].map((h) => (
          <button
            key={h}
            onClick={() => setHorizon(h as any)}
            className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${horizon === h ? "bg-[#1E2022] text-[#F0F5F9] shadow-sm" : "text-[#52616B] hover:bg-[#F0F5F9]"}`}
          >
            {h} Forecast
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <div className="xl:col-span-3">
          <Card title={`Sediment Flux Forecast (${horizon})`} subtitle={`XGB_HISTORY_FULL_GPU · ${horizon} Prediction Horizon · Lat: -6.119, Lon: 106.811`}>
            <div className="h-[380px] min-h-[380px] w-full mt-2 relative">
              {loading && <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 backdrop-blur-sm rounded-lg"><Loader2 className="h-8 w-8 animate-spin text-[#1E2022]" /></div>}
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="band" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C9D6DF" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#C9D6DF" stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#C9D6DF" vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="d" stroke="#52616B" fontSize={11} interval={14} />
                  <YAxis stroke="#52616B" fontSize={11} />
                  <Tooltip contentStyle={{ background: "#fff", border: "1px solid #C9D6DF", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: '10px' }} />
                  <Area type="monotone" dataKey="upper" name="Upper Bound" stroke="transparent" fill="url(#band)" />
                  <Area type="monotone" dataKey="lower" name="Lower Bound" stroke="transparent" fill="#ffffff" fillOpacity={1} />
                  <Line type="monotone" dataKey="historical" name="Observed (Actual)" stroke="#52616B" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="forecast" name="XGBoost Forecast" stroke="#1E2022" strokeWidth={2.5} strokeDasharray="6 3" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="xl:col-span-1 flex flex-col gap-4">
          <Card title="Model Performance" subtitle={`Real-time metrics for ${horizon} horizon`}>
            <div className="flex flex-col gap-4 mt-2">
              {[
                { title: "R² Score", value: metrics.r2, icon: <Activity className="h-8 w-8 text-[#1E2022] opacity-20" />, bg: "bg-[#F0F5F9]", border: "border-[#C9D6DF]" },
                { title: "RMSE (mg/L)", value: metrics.rmse, icon: <Target className="h-6 w-6 text-[#C9D6DF]" />, bg: "bg-white", border: "border-[#C9D6DF]" },
                { title: "MAE (mg/L)", value: metrics.mae, icon: <BarChart2 className="h-6 w-6 text-[#C9D6DF]" />, bg: "bg-white", border: "border-[#C9D6DF]" }
              ].map((m, idx) => (
                <div key={idx} className="group relative rounded-xl p-[1px] overflow-hidden transition-all duration-300">
                  <div className={`absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_30%,#C9D6DF_45%,#52616B_50%,#1E2022_55%,transparent_70%)] animate-[spin_8s_linear_infinite] opacity-10 group-hover:opacity-100 transition-all duration-500`} />
                  <div className={`relative z-10 ${m.bg} border ${m.border} p-4 rounded-[11px] flex items-center justify-between`}>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-[#52616B] tracking-wider">{m.title}</div>
                      <div className={`text-xl font-bold text-[#1E2022]`}>{m.value}</div>
                    </div>
                    {m.icon}
                  </div>
                </div>
              ))}
              <div className="mt-2 text-[11px] text-[#52616B] text-center font-medium">Evaluated on <span className="font-bold text-[#1E2022]">{metrics.count}</span> pairs.</div>
            </div>
          </Card>
        </div>
      </div>

      <DSS maxForecast={metrics.maxPred} />
    </div>
  );
}

function DSS({ maxForecast }: { maxForecast: number }) {
  const status = maxForecast > 120 ? "CRITICAL" : maxForecast > 80 ? "WARNING" : "NORMAL";
  
  const trackColors = useMemo(() => {
    if (status === "CRITICAL") return "from_0deg,transparent_25%,#ef4444_45%,#f97316_55%,transparent_85%";
    if (status === "WARNING") return "from_0deg,transparent_25%,#f59e0b_45%,#eab308_55%,transparent_85%";
    return "from_0deg,transparent_25%,#C9D6DF_45%,#52616B_55%,transparent_85%";
  }, [status]);

  return (
    <div className={`group relative overflow-hidden rounded-2xl p-[1px] transition-all duration-500 ${status === "CRITICAL" ? "hover:shadow-red-500/10" : status === "WARNING" ? "hover:shadow-amber-500/10" : "hover:shadow-[#52616B]/10"}`}>
      <div className={`absolute inset-[-150%] bg-[conic-gradient(${trackColors})] animate-[spin_5s_linear_infinite] opacity-35 group-hover:opacity-100 transition-all duration-500 pointer-events-none`} />
      
      <div className={`relative z-10 bg-white p-6 rounded-[15px] border transition-all duration-300 ${status === "CRITICAL" ? "border-red-200" : status === "WARNING" ? "border-amber-200" : "border-[#C9D6DF]"}`}>
        <div className="relative">
          <div className="flex items-start justify-between gap-6 flex-wrap">
            <div className="flex items-start gap-4">
              <div className={`h-12 w-12 rounded-xl border flex items-center justify-center shadow-sm ${status === "CRITICAL" ? "bg-red-50 border-red-200 text-red-600" : status === "WARNING" ? "bg-amber-50 border-amber-200 text-amber-600" : "bg-[#F0F5F9] border-[#C9D6DF] text-[#1E2022]"}`}>
                {status === "CRITICAL" ? <AlertTriangle className="h-6 w-6" /> : status === "WARNING" ? <ShieldCheck className="h-6 w-6" /> : <CheckCircle className="h-6 w-6" />}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full border text-[10px] font-bold tracking-widest px-2 py-0.5 uppercase ${status === "CRITICAL" ? "bg-red-100 border-red-200 text-red-700" : status === "WARNING" ? "bg-amber-100 border-amber-200 text-amber-700" : "bg-[#F0F5F9] border-[#C9D6DF] text-[#52616B]"}`}>
                    {status === "CRITICAL" ? "Emergency Action" : status === "WARNING" ? "Elevated Risk" : "System Normal"}
                  </span>
                  <span className="text-[10px] text-[#52616B] uppercase tracking-widest font-semibold">DSS Output · XGBoost Data</span>
                </div>
                <h2 className="mt-1 text-xl font-bold text-[#1E2022]">
                  {status === "CRITICAL" ? "Siltasi Ekstrem Terprediksi — Risiko Pendangkalan Alur" : status === "WARNING" ? "Waspada Sedimentasi — Area Pantura & Pelabuhan" : "Kondisi Perairan Aman — Sedimentasi Normal"}
                </h2>
                <p className="text-sm text-[#52616B] mt-1 max-w-2xl font-medium">
                  {status === "CRITICAL" ? `Prediksi menunjukkan konsentrasi sedimen melampaui ${maxForecast.toFixed(1)} mg/L. Tindakan intervensi operasional segera diperlukan.` : status === "WARNING" ? "Model mendeteksi anomali suspensi sedimen di atas batas dasar. Lakukan pemantauan hidrodinamika intensif." : "Prediksi model menunjukkan dinamika sedimen berada pada ambang batas toleransi operasional. Tidak ada tindakan khusus yang diperlukan."}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
            {(status === "CRITICAL" ? [
              { i: Ship, t: "Kerahkan armada pengerukan (dredging) secara proaktif" },
              { i: Anchor, t: "Terbitkan Notice to Mariners — batasi draf kapal besar" },
            ] : status === "WARNING" ? [
              { i: Radar, t: "Tingkatkan frekuensi sampling instrumen ADCP in-situ" },
              { i: ShieldCheck, t: "Analisis ulang anomali pasang surut & pola sirkulasi arus" },
            ] : [
              { i: CheckCircle, t: "Jadwal operasional pelayaran dapat berjalan normal" },
              { i: Radar, t: "Lanjutkan pemantauan otomatis via satelit & buoy" },
            ]).map((a, i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg bg-[#F0F5F9] border border-[#C9D6DF] px-4 py-3">
                <a.i className="h-4 w-4 text-[#1E2022]" />
                <span className="text-sm text-[#1E2022] font-semibold">{a.t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}