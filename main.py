import os
import duckdb
import numpy as np
import pandas as pd
import xarray as xr
from scipy.interpolate import griddata
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="SEDIFLUX API Engine", version="4.0.5")

app.add_middleware(
    CORSMiddleware, 
    allow_origins=["*"], 
    allow_credentials=True, 
    allow_methods=["*"], 
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")

FILE_PRED = os.path.join(DATA_DIR, "SEDIFLUX_PREDICTIONS.parquet")
FILE_CLIMATE = os.path.join(DATA_DIR, "DASHBOARD_CLIMATE.parquet")
FILE_SPECTRAL = os.path.join(DATA_DIR, "DASHBOARD_SPECTRAL.parquet")
FILE_EOF = os.path.join(DATA_DIR, "DASHBOARD_EOF.nc")
FILE_EOF_PARQUET = os.path.join(DATA_DIR, "SPATIAL_EOF_MODES.parquet")

db_conn = None
eof_spatial_cache = []

@app.on_event("startup")
def startup_event():
    global db_conn, eof_spatial_cache
    db_conn = duckdb.connect(':memory:')
    
    if os.path.exists(FILE_EOF):
        try:
            ds = xr.open_dataset(FILE_EOF)
            ds_mean = ds.mean(dim='time') if 'time' in ds.dims else ds
            df_eof = ds_mean.to_dataframe().reset_index().fillna(0)
            df_eof = df_eof.iloc[::100, :]
            eof_spatial_cache = df_eof.to_dict(orient='records')
            ds.close()
            print(f"[INFO] DASHBOARD_EOF.nc dimuat. Grid terekstrak: {len(eof_spatial_cache)}")
        except Exception as e:
            print(f"[ERROR] Ekstraksi NetCDF gagal: {e}")
            
    print("[INFO] DuckDB Engine Ready. Backend beroperasi penuh.")

@app.get("/api/v1/info")
def get_system_info():
    if not os.path.exists(FILE_PRED): raise HTTPException(status_code=404)
    try:
        dates_raw = db_conn.execute(f"SELECT DISTINCT time FROM read_parquet('{FILE_PRED}') ORDER BY time").fetchall()
        # CAST ke DOUBLE langsung di SQL
        peak_ssc = db_conn.execute(f"SELECT CAST(MAX(SSC_TPLUS1_PRED) AS DOUBLE) FROM read_parquet('{FILE_PRED}')").fetchone()[0]
        return {
            "dates": [str(row[0]).split()[0] for row in dates_raw], 
            "kpi": {
                "peak_ssc": round(float(peak_ssc), 1), 
                "r2_score": 0.62, 
                "dmi_index": 0.45, 
                "tidal_range": 1.85
            }
        }
    except Exception as e: 
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/spatial")
def get_spatial_data(target_date: str = Query(...), horizon: int = Query(1)):
    if not os.path.exists(FILE_PRED): raise HTTPException(status_code=404)
    
    col_target = f"SSC_TPLUS{horizon}_PRED"
    # CAST ke DOUBLE langsung di SQL agar Pandas aman
    query = f"SELECT CAST(lat AS DOUBLE) as lat, CAST(lon AS DOUBLE) as lon, CAST({col_target} AS DOUBLE) AS ssc FROM read_parquet('{FILE_PRED}') WHERE CAST(time AS VARCHAR) LIKE '{target_date}%'"
    
    try: 
        df = db_conn.execute(query).fetchdf()
        if df.empty:
            return {"date": target_date, "horizon": horizon, "dlat": 0.00449, "dlon": 0.00449, "data": []}

        points = df[['lon', 'lat']].values
        values = df['ssc'].values

        safe_lon_count = 100
        safe_lat_count = 15
        
        grid_lon = np.linspace(df['lon'].min(), df['lon'].max(), safe_lon_count)
        grid_lat = np.linspace(df['lat'].min(), df['lat'].max(), safe_lat_count)
        grid_lon_mesh, grid_lat_mesh = np.meshgrid(grid_lon, grid_lat)

        grid_ssc = griddata(points, values, (grid_lon_mesh, grid_lat_mesh), method='linear')

        dlon = float((df['lon'].max() - df['lon'].min()) / (safe_lon_count - 1))
        dlat = float((df['lat'].max() - df['lat'].min()) / (safe_lat_count - 1))

        interpolated_records = []
        for i in range(safe_lat_count):
            for j in range(safe_lon_count):
                val = grid_ssc[i, j]
                if not np.isnan(val):
                    interpolated_records.append({
                        "lat": float(grid_lat[i]),
                        "lon": float(grid_lon[j]),
                        "ssc": float(val)
                    })

        return {
            "date": target_date, 
            "horizon": horizon, 
            "dlat": dlat, 
            "dlon": dlon, 
            "data": interpolated_records
        }
    except Exception as e: 
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/forecast")
def get_forecast_data(lat: float, lon: float, horizon: int = Query(1)):
    if not os.path.exists(FILE_PRED): raise HTTPException(status_code=404)
    tol = 1e-4
    query = f"SELECT CAST(time AS VARCHAR) AS date, CAST(SSC_TPLUS{horizon} AS DOUBLE) AS actual, CAST(SSC_TPLUS{horizon}_PRED AS DOUBLE) AS forecast FROM read_parquet('{FILE_PRED}') WHERE CAST(lat AS DOUBLE) BETWEEN {lat - tol} AND {lat + tol} AND CAST(lon AS DOUBLE) BETWEEN {lon - tol} AND {lon + tol} ORDER BY time"
    try: 
        return {"lat": lat, "lon": lon, "horizon": horizon, "data": db_conn.execute(query).fetchdf().to_dict(orient='records')}
    except Exception as e: 
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/climate")
def get_climate_data():
    if not os.path.exists(FILE_CLIMATE): raise HTTPException(status_code=404)
    # CAST ke DOUBLE langsung di SQL
    query = """
        SELECT MONTH(CAST(time AS DATE)) as month_num, 
               CAST(AVG(DMI) AS DOUBLE) as dmi_val, 
               CAST(AVG(Tidal_Range) AS DOUBLE) as tide_val 
        FROM read_parquet('{FILE_CLIMATE}') 
        GROUP BY month_num 
        ORDER BY month_num
    """.replace('{FILE_CLIMATE}', FILE_CLIMATE)
    try:
        df = db_conn.execute(query).fetchdf()
        months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
        return {
            "iod": [{"m": months[int(r['month_num'])-1], "v": round(r['dmi_val'], 2)} for _, r in df.iterrows()],
            "tide": [{"m": months[int(r['month_num'])-1], "v": round(r['tide_val'], 2)} for _, r in df.iterrows()]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/spectral")
def get_spectral_data():
    if not os.path.exists(FILE_SPECTRAL): raise HTTPException(status_code=404)
    # CAST ke DOUBLE langsung di SQL
    query = """
        SELECT CAST(time AS VARCHAR) as date, 
               CAST(STFT_U_LOW_PC1_ENERGY AS DOUBLE) as low_u, 
               CAST(STFT_U_HIGH_PC1_ENERGY AS DOUBLE) as high_u 
        FROM read_parquet('{FILE_SPECTRAL}') 
        WHERE day(CAST(time AS DATE)) % 7 = 0 
        ORDER BY time
    """.replace('{FILE_SPECTRAL}', FILE_SPECTRAL)
    try:
        df = db_conn.execute(query).fetchdf()
        df['date'] = df['date'].str[5:10]
        return df.to_dict(orient='records')
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/timeseries")
def get_timeseries_data():
    if not os.path.exists(FILE_PRED): raise HTTPException(status_code=404)
    # CAST ke DOUBLE langsung di SQL
    query = """
        SELECT CAST(CAST(time AS DATE) AS VARCHAR) as date, 
               CAST(AVG(SSC_TPLUS1) AS DOUBLE) as raw 
        FROM read_parquet('{FILE_PRED}') 
        GROUP BY date 
        ORDER BY date
    """.replace('{FILE_PRED}', FILE_PRED)
    try:
        df = db_conn.execute(query).fetchdf()
        df['ma'] = df['raw'].rolling(window=7, min_periods=1).mean()
        df['anomaly'] = df['raw'] - df['ma']
        df = df.iloc[::2, :]
        return [{"t": str(r['date'])[5:10], "raw": round(r['raw'], 2), "ma": round(r['ma'], 2), "anomaly": round(r['anomaly'], 2)} for _, r in df.iterrows()]
    except Exception as e: 
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/eof")
def get_eof_spatial():
    if not eof_spatial_cache: raise HTTPException(status_code=404, detail="NetCDF data empty")
    return eof_spatial_cache

@app.get("/api/v1/eof-spatial")
def get_eof_spatial_parquet():
    if not os.path.exists(FILE_EOF_PARQUET): 
        raise HTTPException(status_code=404, detail="SPATIAL_EOF_MODES.parquet tidak ditemukan")
    try:
        # CAST ke DOUBLE langsung di SQL
        query = f"SELECT CAST(lat AS DOUBLE) as lat, CAST(lon AS DOUBLE) as lon, CAST(EOF1 AS DOUBLE) as EOF1, CAST(EOF2 AS DOUBLE) as EOF2, CAST(EOF3 AS DOUBLE) as EOF3 FROM read_parquet('{FILE_EOF_PARQUET}')"
        df = db_conn.execute(query).fetchdf().fillna(0)
        return df.to_dict(orient="records")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))