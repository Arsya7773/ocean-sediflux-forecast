import { createFileRoute } from "@tanstack/react-router";
import Dashboard from "@/components/sediflux/Dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SEDIFLUX — Coastal Morphodynamics & Sediment Transport Forecasting" },
      { name: "description", content: "Operational command center for coastal sediment dynamics, spectral analysis, climate teleconnections, and ML-driven forecasting." },
      { property: "og:title", content: "SEDIFLUX — Coastal Sediment Forecasting" },
      { property: "og:description", content: "Operational command center for coastal sediment dynamics and forecasting." },
    ],
  }),
  component: Index,
});

function Index() {
  return <Dashboard />;
}
