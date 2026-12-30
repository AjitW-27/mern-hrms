import React from "react";
import { Checkbox } from "@mui/material";
import DataTable from "./DataTable";
import { PERMISSION_ACTIONS, PERMISSION_MODULES } from "../../config/accessControl";
const actions = PERMISSION_ACTIONS;
export default function PermissionMatrix({ value = {}, onChange }) {
 const toggle = (module, action) => onChange({ ...value, [module]: { ...value[module], [action]: !value[module]?.[action] } });
 return <DataTable fill={false} toolbar={false} pagination={false} maxHeight={520} rows={PERMISSION_MODULES.map(([module]) => ({ id: module, module }))} columns={[{ field: "module", headerName: "Module", renderCell: row => PERMISSION_MODULES.find(([key]) => key === row.module)?.[1] }, ...actions.map(action => ({ field: action, headerName: action, align: "center", minWidth: 85, renderCell: row => <Checkbox inputProps={{ "aria-label": row.module + " " + action }} checked={Boolean(value[row.module]?.[action])} onChange={() => toggle(row.module, action)} /> }))]} />;
}
