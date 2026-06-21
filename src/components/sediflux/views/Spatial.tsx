import { useEffect, useState } from "react";
import { Card } from "../ui";

const getDivergingColor = (value: number) => {
  const maxVal = 0.04; 
  const normalized = Math.max(-1, Math.min(1, value / maxVal));

  if (normalized > 0) {
    const intensity = Math.round(normalized * 255);
    return `rgb(255, ${255 - intensity}, ${255 - intensity})`;
  } else {
    const intensity = Math.round(Math.abs(normalized) * 255);
    return `rgb(${255 - intensity}, ${255 - intensity}, 255)`;
  }
};

export default function Spatial() {
  const [leaflet, setLeaflet] = useState<any>(null);
  const [eofData, setEofData] = useState<any[]>([]);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<'EOF1' | 'EOF2' | 'EOF3'>('EOF1');

  useEffect(() => {
    fetch("http://localhost:8000/api/v1/eof-spatial")
      .then(res => {
        if (!res.ok) throw new Error("Gagal mengambil data EOF dari server Python");
        return res.json();
      })
      .then(data => setEofData(data))
      .catch(err => {
        console.error("API Fetch Error:", err);
        setErrorStatus("Koneksi ke Backend terputus atau file Parquet tidak ditemukan.");
      });
  }, []);

  useEffect(() => {
    import("react-leaflet").then((mod) => {
      setLeaflet(mod);
    }).catch(err => {
      console.error("Gagal memuat Leaflet:", err);
    });
  }, []);

  const center: [number, number] = [-5.966, 106.842];
  const gridOffset = 0.0022;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card className="lg:col-span-3" title="Spatial EOF Patterns (Principal Components)" subtitle="Visualisasi Raster Kontinu dari SPATIAL_EOF_MODES.parquet">
          
          {/* Tombol Kontrol Mode dengan Efek Sparkle */}
          <div className="group relative rounded-xl p-[1px] mb-4 w-fit transition-all duration-300">
            <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_35%,#0ea5e9_45%,#14b8a6_55%,transparent_85%)] animate-[spin_8s_linear_infinite] opacity-20 group-hover:opacity-100 transition-all duration-500 pointer-events-none" />
            <div className="relative z-10 flex gap-2 bg-white p-2 rounded-[11px] border border-[#C9D6DF]">
              {['EOF1', 'EOF2', 'EOF3'].map((mode) => (
                <button
                  key={mode}
                  onClick={() => setActiveMode(mode as any)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                    activeMode === mode 
                      ? "bg-[#1E2022] text-[#F0F5F9] shadow-md" 
                      : "text-[#52616B] hover:bg-[#F0F5F9]"
                  }`}
                >
                  Mode {mode.replace('EOF', '')}
                </button>
              ))}
            </div>
          </div>

          {errorStatus ? (
            <div className="h-[520px] rounded-lg bg-red-50 border border-red-200 flex flex-col items-center justify-center text-center p-6 shadow-inner">
              <span className="text-red-600 font-bold text-lg mb-2">Gagal Memuat Data Spasial</span>
              <span className="text-[#52616B] font-medium text-sm">{errorStatus}</span>
            </div>
          ) : leaflet && eofData.length > 0 ? (
            
            /* Kontainer Peta dengan Efek Sparkle */
            <div className="group relative rounded-xl p-[1px] overflow-hidden transition-all duration-500">
              <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_35%,#0ea5e9_45%,#14b8a6_55%,transparent_85%)] animate-[spin_9s_linear_infinite] opacity-20 group-hover:opacity-100 transition-all duration-500 pointer-events-none" />
              <div className="relative z-10 w-full rounded-[11px] overflow-hidden border border-[#C9D6DF] shadow-inner bg-[#1E2022]">
                <leaflet.MapContainer center={center} zoom={10} preferCanvas={true} className="h-[520px] w-full" scrollWheelZoom>
                  <leaflet.TileLayer
                    attribution="Tiles &copy; Esri"
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                  />
                  
                  {eofData.map((point, idx) => {
                    const lat = point.lat || 0;
                    const lon = point.lon || 0;
                    const val = point[activeMode] || 0;

                    if (lat === 0 && lon === 0) return null;

                    const bounds: [[number, number], [number, number]] = [
                      [lat - gridOffset, lon - gridOffset],
                      [lat + gridOffset, lon + gridOffset]
                    ];

                    return (
                      <leaflet.Rectangle 
                        key={`${idx}-${activeMode}`} 
                        bounds={bounds}
                        pathOptions={{ 
                          color: getDivergingColor(val), 
                          fillColor: getDivergingColor(val), 
                          fillOpacity: 0.85, 
                          stroke: false 
                        }}
                      >
                        <leaflet.Tooltip>
                          <div className="font-sans text-xs">
                            <strong>{activeMode}:</strong> {Number(val).toFixed(5)}<br/>
                            <span className="text-[#52616B]">Lat: {Number(lat).toFixed(4)} | Lon: {Number(lon).toFixed(4)}</span>
                          </div>
                        </leaflet.Tooltip>
                      </leaflet.Rectangle>
                    );
                  })}
                </leaflet.MapContainer>

                <div className="absolute bottom-4 left-4 z-[400] bg-white/95 backdrop-blur-sm p-3 rounded-lg border border-[#C9D6DF] shadow-md">
                  <div className="text-[10px] font-bold text-[#1E2022] uppercase tracking-widest mb-2 text-center">Intensitas Mode</div>
                  <div className="h-2 w-32 rounded-full mb-1" style={{ background: 'linear-gradient(90deg, blue, white, red)' }}></div>
                  <div className="flex justify-between text-[10px] font-bold text-[#52616B]">
                    <span>Negatif</span>
                    <span>Positif</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-[520px] rounded-lg bg-[#F0F5F9] flex flex-col items-center justify-center text-xs font-bold text-[#52616B] shadow-inner">
              <span className="animate-pulse">Mengekstrak matriks EOF dari backend...</span>
            </div>
          )}
        </Card>
        
        <Card title="EOF Parameters" subtitle="Variables from Parquet">
          <ul className="space-y-4 mt-4">
            <li className="group relative rounded-lg p-[2px] overflow-hidden transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
              <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_35%,#38bdf8_45%,#2dd4bf_55%,transparent_85%)] animate-[spin_3s_linear_infinite] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
              <div className="relative z-10 p-3 bg-white border border-[#C9D6DF] rounded-[6px] w-full h-full">
                <span className="block text-xs font-bold text-[#1E2022]">Empirical Orthogonal Functions</span>
                <span className="block text-[10px] text-[#52616B] mt-1">Dekomposisi variansi spasial dari data deret waktu SSC.</span>
              </div>
            </li>
            <li className="p-3 bg-[#F0F5F9] border border-[#C9D6DF] rounded-lg">
              <span className="block text-[10px] text-[#52616B] italic font-medium">Gunakan tombol mode di atas peta untuk berpindah antar Principal Component.</span>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}