import { useState, useEffect, useMemo } from "react";
import { Activity, Droplets, ArrowUpDown, ThermometerSun, AlertTriangle, Clock, Info } from "lucide-react";
import { MapContainer, TileLayer, Rectangle, Tooltip as LeafletTooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Card, KPI } from "../ui";

const getSscColor = (ssc: number) => {
  if (ssc > 80) return '#b91c1c';
  if (ssc > 60) return '#ea580c';
  if (ssc > 45) return '#facc15';
  if (ssc > 30) return '#1E2022';
  if (ssc > 15) return '#52616B';
  return '#C9D6DF';
};

export default function Overview() {
  const [kpiData, setKpiData] = useState<any>(null);
  const [spatialData, setSpatialData] = useState<any[]>([]);
  const [dates, setDates] = useState<string[]>([]);
  const [dateIndex, setDateIndex] = useState(0);
  const [horizon, setHorizon] = useState<"H+1" | "H+7" | "H+30" | "H+90">("H+1");
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(false);

  const halfGrid = 0.002245;

  useEffect(() => {
    fetch("http://localhost:8000/api/v1/info")
      .then((res) => {
        if (!res.ok) throw new Error("Backend unavailable");
        return res.json();
      })
      .then((data) => {
        if (data?.dates) setDates(data.dates);
        if (data?.kpi) setKpiData(data.kpi);
        if (data?.dates?.length > 0) {
          fetchSpatialData(data.dates[0], parseInt(horizon.replace("H+", "")));
        }
        setApiError(false);
      })
      .catch((err) => {
        console.error("API Info Error:", err);
        setApiError(true);
      });
  }, []);

  useEffect(() => {
    if (dates.length > 0) {
      fetchSpatialData(dates[dateIndex], parseInt(horizon.replace("H+", "")));
    }
  }, [horizon]);

  const fetchSpatialData = (targetDate: string, days: number) => {
    if (!targetDate) return;
    setLoading(true);
    fetch(`http://localhost:8000/api/v1/spatial?target_date=${targetDate}&horizon=${days}`)
      .then((res) => res.json())
      .then((json) => { 
        if (json?.data) setSpatialData(json.data); 
      })
      .catch((err) => console.error("Spatial API Error:", err))
      .finally(() => setLoading(false));
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newIndex = parseInt(e.target.value);
    setDateIndex(newIndex);
    fetchSpatialData(dates[newIndex], parseInt(horizon.replace("H+", "")));
  };

  const dynamicAlerts = useMemo(() => {
    if (!spatialData.length) return [];
    
    const maxSsc = Math.max(...spatialData.map(d => d.ssc || 0));
    const alerts = [];

    if (maxSsc > 80) {
      alerts.push({ lvl: "warn", t: "CRITICAL", msg: `Konsentrasi sedimen ekstrem terdeteksi: ${maxSsc.toFixed(1)} mg/L.` });
      alerts.push({ lvl: "warn", t: "ACTION", msg: `Batas aman navigasi kapal terlampaui pada horizon ${horizon}.` });
    } else if (maxSsc > 60) {
      alerts.push({ lvl: "info", t: "WARNING", msg: `Peningkatan SSC hingga ${maxSsc.toFixed(1)} mg/L. Observasi lebih lanjut disarankan.` });
    } else {
      alerts.push({ lvl: "safe", t: "NORMAL", msg: `Kondisi perairan stabil. Nilai puncak SSC: ${maxSsc.toFixed(1)} mg/L.` });
      alerts.push({ lvl: "safe", t: "STATUS", msg: "Tidak ada indikasi siltasi signifikan." });
    }
    
    return alerts;
  }, [spatialData, horizon]);

  return (
    <div className="space-y-6">
      {apiError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-medium flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" /> 
          Koneksi ke Backend terputus. Pastikan terminal Python (uvicorn) sedang berjalan.
        </div>
      )}

      {/* Kotak-kotak KPI Teks dengan Efek Sparkle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Peak SSC (Overall)", value: kpiData ? kpiData.peak_ssc : "—", unit: "mg/L", delta: "Data Observasi", tone: "cyan", icon: <Droplets className="h-4 w-4 text-[#1E2022]" /> },
          { label: "Max Tidal Range", value: kpiData ? kpiData.tidal_range : "—", unit: "m", delta: "Harmonic tide reconstruction", tone: "teal", icon: <ArrowUpDown className="h-4 w-4 text-[#52616B]" /> },
          { label: "DMI Index", value: kpiData ? `+${kpiData.dmi_index}` : "—", unit: "°C", delta: "Positive Dipole Mode", tone: "cyan", icon: <ThermometerSun className="h-4 w-4 text-[#1E2022]" /> },
          { label: "Model R² Score", value: kpiData ? kpiData.r2_score : "—", unit: "", delta: "XGB_HISTORY_FULL_GPU", tone: "teal", icon: <Activity className="h-4 w-4 text-[#52616B]" /> }
        ].map((kpi, idx) => (
          <div key={idx} className="group relative rounded-xl p-[1px] overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
            <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_35%,#0ea5e9_45%,#14b8a6_55%,transparent_85%)] animate-[spin_7s_linear_infinite] opacity-20 group-hover:opacity-100 transition-all duration-500 pointer-events-none" />
            <div className="relative z-10 bg-white rounded-[11px] h-full w-full">
              <KPI {...kpi} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2" title="Spatial SSC Distribution (Continuous Raster Grid)" subtitle={`Resolusi Grid ~500m · Pantura Region · ${horizon} Forecast`}>
          
          {/* Kotak Kontrol Waktu dengan Efek Sparkle */}
          <div className="group relative overflow-hidden rounded-xl p-[1px] mb-4 transition-all duration-300">
            <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_35%,#0ea5e9_50%,#14b8a6_60%,transparent_85%)] animate-[spin_10s_linear_infinite] opacity-15 group-hover:opacity-100 transition-all duration-500" />
            <div className="relative z-10 flex flex-col gap-4 bg-white p-4 rounded-[11px]">
              <div className="flex items-center gap-2">
                {["H+1", "H+7", "H+30", "H+90"].map((h) => (
                  <button
                    key={h}
                    onClick={() => setHorizon(h as any)}
                    className={`px-3 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${horizon === h ? "bg-[#1E2022] text-[#F0F5F9]" : "bg-[#F0F5F9] text-[#52616B] hover:bg-[#C9D6DF]"}`}
                  >
                    {h}
                  </button>
                ))}
                {loading && <span className="text-xs text-[#52616B] animate-pulse ml-auto font-medium">Rendering Grid...</span>}
              </div>

              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-[#52616B]" />
                <span className="text-sm font-bold text-[#1E2022] w-24">
                  {dates.length > 0 ? dates[dateIndex] : "---"}
                </span>
                {dates.length > 0 && (
                  <input 
                    type="range" min="0" max={dates.length - 1} step="1" 
                    value={dateIndex} onChange={handleSliderChange}
                    className="flex-1 h-1.5 bg-[#C9D6DF] rounded-lg appearance-none cursor-pointer accent-[#1E2022]"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Kotak Kontainer Peta dengan Efek Sparkle */}
          <div className="group relative rounded-xl p-[1px] overflow-hidden transition-all duration-500">
            <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_35%,#0ea5e9_45%,#14b8a6_55%,transparent_85%)] animate-[spin_9s_linear_infinite] opacity-20 group-hover:opacity-100 transition-all duration-500 pointer-events-none" />
            <div className="w-full h-[400px] rounded-[11px] overflow-hidden z-0 relative shadow-inner bg-black">
              <MapContainer center={[-6.104, 106.845]} zoom={12} preferCanvas={true} style={{ height: '100%', width: '100%', zIndex: 1 }}>
                <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution='Tiles &copy; Esri' />
                
                {spatialData.map((point, idx) => {
                  const color = getSscColor(point.ssc);
                  return (
                    <Rectangle 
                      key={`${point.lat}-${point.lon}-${idx}`}
                      bounds={[
                        [point.lat - halfGrid, point.lon - halfGrid],
                        [point.lat + halfGrid, point.lon + halfGrid]
                      ]}
                      pathOptions={{ 
                        color: color,
                        fillColor: color, 
                        fillOpacity: 1, 
                        stroke: false 
                      }}
                    >
                      <LeafletTooltip>
                        <div className="font-sans text-xs">
                          <strong>Lat:</strong> {point.lat.toFixed(4)}<br/>
                          <strong>Lon:</strong> {point.lon.toFixed(4)}<br/>
                          <strong>SSC:</strong> {point.ssc.toFixed(1)} mg/L
                        </div>
                      </LeafletTooltip>
                    </Rectangle>
                  );
                })}
              </MapContainer>

              <div className="absolute bottom-4 left-4 z-[400] bg-white/95 backdrop-blur-sm p-3 rounded-lg border border-[#C9D6DF] shadow-md">
                <div className="text-[10px] font-bold text-[#1E2022] uppercase tracking-widest mb-2">SSC (mg/L)</div>
                <div className="flex flex-col gap-1.5">
                  {[
                    { label: '> 80', color: '#b91c1c' }, 
                    { label: '60 - 80', color: '#ea580c' },
                    { label: '45 - 60', color: '#facc15' }, 
                    { label: '30 - 45', color: '#1E2022' },
                    { label: '15 - 30', color: '#52616B' }, 
                    { label: '< 15', color: '#C9D6DF' }
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: item.color }}></div>
                      <span className="text-xs font-medium text-[#52616B]">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card title="System Alerts" subtitle="Based on dynamic spatial analysis" accent={<Activity className="h-4 w-4 text-[#52616B]" />}>
          <ul className="space-y-3">
            {dynamicAlerts.map((a, i) => (
              <li key={i} className="flex gap-3 rounded-lg bg-[#F0F5F9] p-3 border border-[#C9D6DF]">
                {a.lvl === "warn" ? (
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                ) : a.lvl === "info" ? (
                  <Info className="h-4 w-4 text-[#1E2022] shrink-0 mt-0.5" />
                ) : (
                  <div className="mt-1 h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                )}
                <div className="flex-1">
                  <div className="text-xs text-[#52616B] font-mono font-bold">{a.t}</div>
                  <div className={`text-sm font-medium mt-0.5 ${a.lvl === "warn" ? "text-red-700" : "text-[#1E2022]"}`}>{a.msg}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}