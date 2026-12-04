import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Box, Stack, Typography } from "@mui/material";
import { ArrowBackOutlined, FilterAltOutlined, RefreshOutlined } from "@mui/icons-material";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, Select } from "../../components/common/UI";
import DataTable from "../../components/common/DataTable";
import { fetchCollection } from "../../lib/collections";

const reports = {
  employees: { endpoint: "/employees", title: "Employee report", filter: (row, value, field) => !value || String(typeof row[field] === "object" ? row[field]?.name || row[field]?._id : row[field] || "").toLowerCase() === value.toLowerCase(), columns: ["employeeId", "fullName", "department", "designation", "employmentType", "status"] },
  attendance: { endpoint: "/attendance", title: "Attendance report", filter: (row, value, field) => !value || String(row[field] || "").toLowerCase() === value.toLowerCase(), columns: ["employeeId", "date", "checkIn", "checkOut", "status"] },
  projects: { endpoint: "/projects", title: "Project report", filter: (row, value, field) => !value || String(row[field] || "").toLowerCase() === value.toLowerCase(), columns: ["name", "owner", "startDate", "deadline", "status", "progress"] },
  candidates: { endpoint: "/enterprise/recruitment/candidates", title: "Candidate report", filter: (row, value, field) => !value || String(row[field] || "").toLowerCase() === value.toLowerCase(), columns: ["name", "email", "phone", "stage", "rating"] },
  jobs: { endpoint: "/enterprise/recruitment/jobs", title: "Job openings", filter: (row, value, field) => !value || String(row[field] || "").toLowerCase() === value.toLowerCase(), columns: ["title", "department", "openings", "employmentType", "status"] },
};
const valueOf = value => typeof value === "object" && value !== null ? value.name || value.fullName || value.title || value._id || "—" : value ?? "—";
export default function DashboardDrilldown() {
  const [params] = useSearchParams(), navigate = useNavigate(); const type = params.get("type") || "employees", field = params.get("field") || "", selected = params.get("value") || ""; const config = reports[type] || reports.employees;
  const [rows, setRows] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState(""), [query, setQuery] = useState("");
  const load = useCallback(async () => { setLoading(true); setError(""); try { setRows(await fetchCollection(config.endpoint)); } catch (err) { setError(err?.response?.data?.message || "Unable to load the selected report."); } finally { setLoading(false); } }, [config.endpoint]);
  useEffect(() => { load(); }, [load]);
  const filtered = useMemo(() => rows.filter(row => config.filter(row, selected, field)).filter(row => !query || Object.values(row).some(value => String(valueOf(value)).toLowerCase().includes(query.toLowerCase()))), [config, field, query, rows, selected]);
  const columns = config.columns.filter(fieldName => rows.some(row => row[fieldName] !== undefined)).map(fieldName => ({ field: fieldName, headerName: fieldName.replace(/([A-Z])/g, " $1").replace(/^./, char => char.toUpperCase()), renderCell: row => valueOf(row[fieldName]) }));
  return <Box sx={{ minWidth: 0 }}><Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} gap={2} sx={{ mb: 2 }}><Box><Button variant="ghost" startIcon={<ArrowBackOutlined />} onClick={() => navigate("/dashboard")}>Back to Dashboard</Button><Typography variant="h1">{config.title}</Typography><Typography variant="body2">{selected ? `${field}: ${selected}` : "All authorized records"} · {filtered.length} matching records</Typography></Box><Button variant="outline" startIcon={<RefreshOutlined />} onClick={load}>Refresh</Button></Stack><DataTable rows={filtered} columns={columns.length ? columns : [{ field: "_id", headerName: "Record" }]} loading={loading} error={error} onRetry={load} onRefresh={load} searchValue={query} onSearchChange={setQuery} searchPlaceholder="Search report" toolbarLeft={selected && <Select label="Active filter" value={selected} disabled options={[{ value: selected, label: `${field}: ${selected}` }]} />} /></Box>;
}
