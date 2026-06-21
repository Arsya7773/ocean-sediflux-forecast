import type { ReactNode } from "react";

export function Card({
  children, className = "", title, subtitle, accent,
}: {
  children: ReactNode; className?: string; title?: string; subtitle?: string; accent?: ReactNode;
}) {
  return (
    <div className={`rounded-xl border border-[#C9D6DF] bg-white shadow-sm overflow-hidden transition-all duration-300 hover:shadow-md ${className}`}>
      {(title || subtitle || accent) && (
        <div className="flex items-start justify-between px-5 pt-4 pb-3 border-b border-[#C9D6DF] bg-[#F0F5F9]/50">
          <div>
            {title && <h3 className="text-sm font-bold text-[#1E2022] tracking-wide">{title}</h3>}
            {subtitle && <p className="text-xs text-[#52616B] font-medium mt-0.5">{subtitle}</p>}
          </div>
          {accent}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

export function KPI({
  label, value, unit, delta, icon, tone = "cyan",
}: {
  label: string; value: string | number; unit?: string; delta?: string;
  icon?: ReactNode; tone?: "cyan" | "teal" | "warn" | "danger";
}) {
  // Pemetaan warna dasar teks
  const toneMap: Record<string, string> = {
    cyan: "text-[#1E2022]",
    teal: "text-[#52616B]",
    warn: "text-amber-700",
    danger: "text-red-700",
  };

  // DIPERTEGAS: Pemetaan warna garis kilauan (Sparkle Glow)
  // Warna dibuat jauh lebih cerah dan neon agar terlihat jelas
  const glowColor: Record<string, string> = {
    cyan: "#38bdf8",   // Light Blue Neon (Lebih terang dari slate)
    teal: "#2dd4bf",   // Teal Neon
    warn: "#fbbf24",   // Amber Neon
    danger: "#f87171", // Red Neon
  };

  return (
    // Wadah terluar untuk efek levitasi dan margin border animasi
    <div className="relative overflow-hidden rounded-xl bg-slate-200 transition-transform duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl group">
      
      {/* ANIMASI SPARKLE YANG DIPERTEGAS
        - opacity dinaikkan (opacity-0 ke opacity-100)
        - durasi putaran dipercepat (spin_2.5s)
        - spread conic-gradient diubah agar terlihat seperti sinar tajam
      */}
      <div 
        className="absolute inset-[-150%] animate-[spin_2.5s_linear_infinite] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: `conic-gradient(from 0deg, transparent 0 270deg, ${glowColor[tone]} 360deg)`
        }}
      />

      {/* KARTU UTAMA (INSET)
        - Jarak m-[2px] diperlebar agar garis cahaya yang muter lebih tebal
      */}
      <div className={`relative m-[2px] h-[calc(100%-4px)] w-[calc(100%-4px)] rounded-[10px] bg-white p-4 transition-colors duration-300 ${toneMap[tone]} z-10`}>
        <div className="flex items-center justify-between">
          <div className="text-[11px] uppercase tracking-widest font-bold text-[#52616B] opacity-70 transition-opacity duration-300 group-hover:opacity-100">
            {label}
          </div>
          <div className="opacity-80 transition-transform duration-300 group-hover:scale-125 group-hover:opacity-100 group-hover:text-blue-500">
            {icon}
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <div className="text-3xl font-black tabular-nums tracking-tight">{value}</div>
          {unit && <div className="text-xs font-bold opacity-70">{unit}</div>}
        </div>
        {delta && (
          <div className="text-[11px] mt-1 font-medium opacity-70 text-[#52616B]">
            {delta}
          </div>
        )}
      </div>
    </div>
  );
}

// Konfigurasi warna untuk grafik Recharts agar bisa dipanggil dari file lain
export const chartGrid = "#E2E8F0"; 
export const chartAxis = "#94A3B8";