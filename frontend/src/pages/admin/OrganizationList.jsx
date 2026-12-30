import React, { useEffect, useState } from "react";
import { Box } from "@mui/material";
import execReq from "../../lib/execReq";
import DataTable from "../../components/common/DataTable";
import { Badge } from "../../components/common/UI";

export default function OrganizationList() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = () => {
    setLoading(true); setError("");
    execReq("/organizations")
      .then(({ data }) => setRows(data.data || data || []))
      .catch((err) => setError(err?.response?.data?.message || "Unable to load organizations."))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);
  return (
    <Box sx={{ minWidth: 0 }}>
      <DataTable
        rows={rows}
        loading={loading}
        error={error}
        onRefresh={load}
        searchPlaceholder="Search organizations"
        emptyMessage="No organizations available."
        columns={[
          { field: "name", headerName: "Name", minWidth: 180 },
          { field: "code", headerName: "Code", minWidth: 120 },
          { field: "email", headerName: "Email", minWidth: 220 },
          { field: "phone", headerName: "Phone", minWidth: 140 },
          { field: "industry", headerName: "Industry", minWidth: 150 },
          { field: "isActive", headerName: "Status", minWidth: 120, renderCell: (row) => <Badge label={row.isActive === false ? "Inactive" : "Active"} /> },
        ]}
      />
    </Box>
  );
}
