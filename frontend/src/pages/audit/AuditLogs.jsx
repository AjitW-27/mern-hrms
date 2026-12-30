import { Badge as Chip } from "../../components/common/UI";
import React, { useCallback, useEffect, useState } from "react";
import { Box } from "@mui/material";
import PageHeader from "../../components/common/PageHeader";
import DataTable from "../../components/common/DataTable";
import execReq from "../../lib/execReq";
import { downloadBlob } from "../../lib/exportUtils";

const AuditLogs = () => {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true), [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data } = await execReq("/audit-logs", { params: { page: page + 1, limit: pageSize, search: search || undefined } });
      setRows(Array.isArray(data) ? data : data.data || []);
      setTotal(Number(data?.total || 0));
    } catch (err) { setError(err?.response?.data?.message || "Unable to load audit logs."); } finally { setLoading(false); }
  }, [page, pageSize, search]);
  useEffect(() => { load(); }, [load]);
  const exportAll = async () => {
    const limit = 100;
    let nextPage = 1;
    let all = [];
    let total = 1;
    while (all.length < total) {
      const { data } = await execReq("/audit-logs", { params: { page: nextPage++, limit, search: search || undefined } });
      all.push(...(data.data || []));
      total = Number(data.total || all.length);
      if (!(data.data || []).length) break;
    }
    const headings = ["User", "Action", "Entity", "Status", "IP", "Time"];
    const values = all.map((row) => [
      row.actor?.name || row.actor?.email || "System",
      row.action || "",
      row.entityType || "",
      row.metadata?.status || "",
      row.ipAddress || "",
      row.createdAt ? new Date(row.createdAt).toLocaleString("en-GB") : "",
    ]);
    const csv = [headings, ...values].map((line) => line.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), "audit-logs.csv");
  };

  return (
    <Box>
      <PageHeader title="Audit Logs" description="Review security and operational activity captured by the backend audit middleware." />
          <DataTable
            loading={loading}
            error={error}
            onRetry={load}
            onRefresh={load}
            config={{ onExportClick: exportAll }}
            minWidth={820}
            rows={rows}
            totalCount={total}
            paginationMode="server"
            page={page}
            rowsPerPage={pageSize}
            rowsPerPageOptions={[10,25,50,100]}
            onPageChange={(_, next) => setPage(next)}
            onRowsPerPageChange={(event) => { setPageSize(Number(event.target.value)); setPage(0); }}
            searchValue={search}
            onSearchChange={(value) => { setSearch(value); setPage(0); }}
            emptyMessage="No audit logs available."
            columns={[
            { field: "user", headerName: "User", valueGetter: (row) => row.actor?.name || row.actor?.email || row.user?.name || "System" },
            { field: "method", headerName: "Method", renderCell: (row) => <Chip size="small" label={row.action?.split(" ")[0] || row.method || "ACTION"} /> },
            { field: "path", headerName: "Path", valueGetter: (row) => row.action || row.path || row.resource || row.entityType || "-" },
            { field: "status", headerName: "Status", valueGetter: (row) => row.metadata?.status || row.statusCode || row.status || "-" },
            { field: "ip", headerName: "IP", valueGetter: (row) => row.ipAddress || row.ip || "-" },
            { field: "createdAt", headerName: "Date & time", minWidth: 190, valueGetter: (row) => row.createdAt ? new Date(row.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" }) : "-" },
          ]} />
    </Box>
  );
};

export default AuditLogs;
