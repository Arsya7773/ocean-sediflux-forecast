import { useEffect, useState } from "react";
import {
  Activity, Waves, BarChart3, Map as MapIcon, CloudLightning,
  LineChart as LineChartIcon, Radio, AlertTriangle, CheckCircle2, Gauge,
} from "lucide-react";
import Overview from "./views/Overview";
import TimeSeries from "./views/TimeSeries";
import Spectral from "./views/Spectral";
import Spatial from "./views/Spatial";
import Climate from "./views/Climate";
import Forecasting from "./views/Forecasting";

type ViewKey = "overview" | "timeseries" | "spectral" | "spatial" | "climate" | "forecast";

const NAV: { key: ViewKey; label: string; icon: typeof Activity; hint: string }[] = [
  { key: "overview", label: "Overview", icon: Gauge, hint: "Mission control" },
  { key: "timeseries", label: "Time Series", icon: LineChartIcon, hint: "Raw / detrended" },
  { key: "spectral", label: "Spectral Analysis", icon: Radio, hint: "FFT · Wavelet" },
  { key: "spatial", label: "Spatial EOF", icon: MapIcon, hint: "Geo distribution" },
  { key: "climate", label: "Climate Relation", icon: CloudLightning, hint: "ENSO · IOD" },
  { key: "forecast", label: "Forecasting", icon: BarChart3, hint: "XGBoost · LSTM" },
];

export default function Dashboard() {
  const [view, setView] = useState<ViewKey>("overview");
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#F0F5F9] text-[#1E2022] flex font-sans">
      <aside className="w-64 shrink-0 border-r border-[#C9D6DF] bg-white flex flex-col relative z-10 shadow-sm">
        <div className="px-5 py-6 border-b border-[#C9D6DF]/50">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-[#1E2022] flex items-center justify-center shadow-md shadow-[#1E2022]/20">
              <Waves className="h-6 w-6 text-[#F0F5F9]" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-widest text-[#1E2022]">SEDIFLUX</div>
              <div className="text-[10px] text-[#52616B] uppercase tracking-wider mt-0.5 font-bold">Coastal Ops v2.6</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = view === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setView(item.key)}
                className={`w-full group flex items-center gap-3 rounded-lg px-3 py-3 text-left transition-all duration-200 cursor-pointer ${
                  active
                    ? "bg-[#C9D6DF]/40 text-[#1E2022] font-bold shadow-[inset_4px_0_0_0_#1E2022]"
                    : "text-[#52616B] hover:bg-[#F0F5F9] hover:text-[#1E2022] font-medium"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-[#1E2022]" : "opacity-60 group-hover:opacity-100"}`} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm">{item.label}</div>
                  <div className={`text-[10px] uppercase tracking-wider mt-0.5 ${active ? "text-[#52616B]" : "text-[#C9D6DF]"}`}>
                    {item.hint}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#C9D6DF]/50">
          <div className="group relative rounded-lg p-[1px] overflow-hidden transition-all duration-300">
            <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_35%,#C9D6DF_45%,#52616B_55%,transparent_85%)] animate-[spin_8s_linear_infinite] opacity-30 group-hover:opacity-100 transition-all duration-500 pointer-events-none" />
            <div className="relative z-10 rounded-[7px] bg-[#F0F5F9] border border-[#C9D6DF] p-3 text-xs w-full h-full">
              <div className="flex items-center gap-2 text-[#1E2022] font-bold">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#52616B]" /> Telemetry Healthy
              </div>
              <div className="text-[#52616B] mt-1.5 font-medium">14 buoys · 6 ADCPs · 3 sat feeds</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-[#C9D6DF] bg-white flex items-center justify-between px-6 shadow-sm z-0">
          <div>
            <h1 className="text-base font-bold leading-tight text-[#1E2022]">
              Coastal Morphodynamics & Sediment Transport Forecasting
            </h1>
            <p className="text-[11px] text-[#52616B] mt-0.5 font-medium">
              Region: Java North Coast · Grid 0.05° · Operator: NOC-Jakarta
            </p>
          </div>
          <div className="flex items-center gap-5">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-widest text-[#52616B] mb-0.5 font-bold">UTC+07</div>
              <div className="text-sm font-mono tabular-nums text-[#1E2022] font-bold">
                {now.toLocaleString("en-GB", { hour12: false })}
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-full border border-[#52616B]/30 bg-[#F0F5F9] px-3.5 py-1.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-[#52616B] opacity-30 animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#1E2022]" />
              </span>
              <span className="text-[11px] font-bold text-[#1E2022] uppercase tracking-widest">
                System Online
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 bg-[#F0F5F9]">
          {view === "overview" && <Overview />}
          {view === "timeseries" && <TimeSeries />}
          {view === "spectral" && <Spectral />}
          {view === "spatial" && <Spatial />}
          {view === "climate" && <Climate />}
          {view === "forecast" && <Forecasting />}
        </main>
      </div>
    </div>
  );
}

export { AlertTriangle };