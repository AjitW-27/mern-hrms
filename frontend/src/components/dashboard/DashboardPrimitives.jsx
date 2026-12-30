import React from "react";

export function Pill({ children, tone = "orange", size = "" }) {
  return <span className={`dashboard-pill dashboard-pill--${tone} ${size ? `dashboard-pill--${size}` : ""}`}>{children}</span>;
}

export function EmptyState({ title = "No data yet", description = "There is nothing to show here yet.", icon = "—" }) {
  return <div className="dashboard-empty"><span className="dashboard-empty__icon">{icon}</span><strong>{title}</strong><small>{description}</small></div>;
}

export function StatTile({ tone = "orange", icon, value, label, detail }) {
  return <div className={`dashboard-stat-tile dashboard-stat-tile--${tone}`}><span className="dashboard-stat-tile__icon">{icon}</span><div><strong>{value}</strong><small>{label}</small>{detail && <Pill tone={tone}>{detail}</Pill>}</div></div>;
}

export function KpiCard({ title, icon, value, onClick }) {
  return <button type="button" className="dashboard-kpi" onClick={onClick}><span className="dashboard-kpi__head"><span className="dashboard-kpi__icon">{icon}</span><span>{title}</span></span><strong>{value ?? "—"}</strong><span className="dashboard-kpi__link">View Details <span aria-hidden="true">→</span></span></button>;
}

export const designTokens = {
  brand: "#F26522", page: "#F5F6FA", border: "#EDEFF4", radius: 16,
};
