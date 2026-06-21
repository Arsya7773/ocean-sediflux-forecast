# 🌊 SEDIFLUX: Coastal Morphodynamics & Sediment Transport Forecasting

A high-performance, client-side oceanographic dashboard for real-time analysis of Sea Surface Temperature (SST), wind dynamics, and Suspended Sediment Concentration (SSC) forecasting. Built with an XGBoost pipeline, DuckDB spatial engine, and interactive React visualizations to support coastal decision-making.

This dashboard serves as the operational front-end for the SEDIFLUX project, analyzing over 8 million spatial records (2019-2023) across the Java North Coast to predict extreme siltation events.

---

## ✨ Key Features
* **Mission Control (Overview):** Real-time monitoring with dynamic thresholds (Critical/Warning/Normal) and a continuous Leaflet Canvas Splatting raster map.
* **Signal Decomposition (Time Series):** Additive extraction of raw SSC signals from 7-day moving averages.
* **Spectral Analysis (Frequency Domain):** STFT (Short-Time Fourier Transform) visualization comparing Sub-tidal (Low Freq) vs. Tidal (High Freq) energy density.
* **Spatial EOF (Geo Distribution):** Interactive mapping of Empirical Orthogonal Functions (Principal Components) for spatial variance decomposition.
* **Climate Teleconnection:** Diverging correlation analysis between Sediment vs. Tidal Range and Sediment vs. IOD (Dipole Mode Index).
* **Multi-Horizon Forecasting:** XGBoost V2 evaluation overlaying historical data with H+1, H+7, H+30, and H+90 predictions.

---

## 🧠 Machine Learning Engine (XGBoost)
The core of SEDIFLUX is powered by an optimized XGBoost Regressor trained on extensive oceanographic data.

### Data Sources
1. **SSC (MODIS Aqua/Terra):** 2019 - 2023
2. **Ocean Current (HYCOM):** Water U, Water V
3. **Climate Index:** Dipole Mode Index (DMI)
4. **Tidal Data:** Harmonic Tide Reconstruction
5. **Feature Engineering:** EOF, FFT, STFT

### Training Strategy & Performance
* **Split:** Trained on 2019-2022 data (1,461 days), Tested on 2023 data (275 days) for valid time-series evaluation.
* **Algorithm:** `XGBoost Regressor` (n_estimators: 100, max_depth: 6, learning_rate: 0.1, tree_method: hist, device: CUDA GPU).
* **Feature Selection:** While the pipeline supports 150+ features, the production model uses an optimized subset of **27 features** based on SHAP analysis to maximize computational efficiency without sacrificing accuracy. 

**Top features include:** `SSC_NOW`, `SSC_PC1`, `water_u`, `STFT_V_LOW_PC2_MAX`, `STFT_U_MID_PC3_STD`, `U_PC1_MEAN`, `DMI`, and `Mean_Tide`.

---

## 🏗️ System Architecture

### 1. Data Pipeline (`/notebooks`)
Jupyter notebooks containing the raw data ingestion, preprocessing, aggressive feature engineering, and model training. Outputs are serialized into highly compressed formats.

### 2. Backend Engine (`main.py`)
* **Tech Stack:** Python 3.10+, FastAPI, DuckDB, NumPy, SciPy.
* **Logic:** Utilizes in-memory DuckDB queries against Parquet files for out-of-core processing. Implements aggressive spatial subsampling and Scipy 2D linear interpolation (`griddata`) for memory-safe API delivery.

### 3. Frontend Dashboard (`/src`)
* **Tech Stack:** React 18, Vite, TypeScript, Tailwind CSS, Shadcn UI.
* **Viz:** Recharts (Data Visualization), React-Leaflet (Geospatial Mapping).

---

## 📂 Data Structure Requirements
Due to GitHub's file size limitations, the raw multi-gigabyte `.parquet` and `.nc` files are excluded from this repository. 

To run this dashboard locally, you must download the ML Engine outputs and place them strictly in the `data/` directory.

### Download Instructions
📥 **[Insert Google Drive / Zenodo / Cloud Storage Link Here]**
*(Note to users: Download the data zip file from the link above and extract it into the `sediflux-dashboard/data/` folder).*

### Required Schema Format
The backend expects the following exact files and column schemas to function correctly:

1. `SEDIFLUX_PREDICTIONS.parquet`
   * **Columns:** `time` (Timestamp), `lat` (Float), `lon` (Float), `SSC_TPLUS1` to `SSC_TPLUS90` (Float), `SSC_TPLUS1_PRED` to `SSC_TPLUS90_PRED` (Float).
2. `DASHBOARD_CLIMATE.parquet`
   * **Columns:** `time` (Timestamp), `DMI` (Float), `Tidal_Range` (Float).
3. `DASHBOARD_SPECTRAL.parquet`
   * **Columns:** `time` (Timestamp), `STFT_U_LOW_PC1_ENERGY` (Float), `STFT_U_HIGH_PC1_ENERGY` (Float).
4. `SPATIAL_EOF_MODES.parquet`
   * **Columns:** `lat` (Float), `lon` (Float), `EOF1`, `EOF2`, `EOF3` (Float).
5. `DASHBOARD_EOF.nc`
   * **Format:** Standard NetCDF4 with `time`, `lat`, `lon` dimensions.

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** (v18+)
* **Python** (v3.10+)

### 1. Setup Data
Ensure the `data/` folder is populated as per the instructions above.

### 2. Start the Backend API
Open a terminal, install the dependencies, and run the FastAPI server:
```bash
# Install required Python packages
pip install fastapi uvicorn duckdb pandas xarray scipy netCDF4

# Run the backend server
uvicorn main:app --reload --port 8000
```
*The backend will now serve data at `http://localhost:8000`.*

### 3. Start the Frontend Dashboard
Open a new terminal window:
```bash
# Install Node dependencies
npm install

# Start the Vite development server
npm run dev
```
*The dashboard is now accessible at `http://localhost:8080` (or the port specified by Vite).*

---

## 🔬 Scientific Conclusions
Based on the SHAP analysis conducted in this project, the sequence of feature contribution to SSC prediction is:
1. Historical SSC (`SSC_NOW`)
2. Spatial Variance (`SSC EOF`)
3. Spectral Energy (`STFT`)
4. Current Dynamics (`EOF Current`)
5. Climate Anomalies (`DMI`)
6. Tidal Energy (`Tide`)

---

## 👨‍💻 Contributors
Developed for Oceanographic Data Analysis Method course.

**Machine Learning, Feature Engineering & Modeling:**
* M. Rahmadhany Ajie S. (12923081)
* Mohammad Khalif Mahadi (12923106)
* M. A'bid Arsyad Majid (12923108)

**System Architecture & Full-Stack Development:**
* M. A'bid Arsyad Majid (12923108)