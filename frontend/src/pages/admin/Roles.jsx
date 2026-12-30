import { Badge, Button, ConfirmDialog, IconButton, Input as TextField } from "../../components/common/UI";
import { colors as themeColors } from "../../theme/designTokens";
import React, { useEffect, useState } from "react";
import { Alert, Box, Drawer, Grid, MenuItem, Stack, Typography } from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import execReq from "../../lib/execReq";
import DataTable from "../../components/common/DataTable";
import { PERMISSION_MODULES, PERMISSION_ACTIONS } from "../../config/accessControl";

const defaultRoleForm = { name: "", code: "", description: "", isActive: true, permissions: Object.fromEntries(PERMISSION_MODULES.map(([m]) => [m, Object.fromEntries(PERMISSION_ACTIONS.map((a) => [a, false]))])) };

const RoleEditor = ({ roles, onRefresh, loading, loadError }) => {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultRoleForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteRole, setDeleteRole] = useState(null);

  const openCreate = () => {
    setEditing(null);
    setError("");
    setForm(defaultRoleForm);
    setOpen(true);
  };

  const openEdit = (role) => {
    setEditing(role);
    setError("");
    setForm({
      name: role.name || "",
      code: role.code || "",
      description: role.description || "",
    isActive: role.isActive !== false,
      permissions: role.permissions || defaultRoleForm.permissions,
    });
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setEditing(null);
    setError("");
  };

  const generateCode = (value) =>
    value
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "");

  const submit = async () => {
    setSaving(true);
    setError("");
    try {
      const name = form.name.trim();
      const payload = {
        name,
        code: form.code.trim(),
        description: form.description.trim(), permissions: form.permissions,
        isActive: form.isActive,
      };
      if (editing?._id) {
        if (editing.isSystemRole) {
          await execReq.put(`/rbac/roles/${editing._id}`, { isActive: form.isActive });
        } else {
          await execReq.put(`/rbac/roles/${editing._id}`, payload);
        }
      } else await execReq.post("/rbac/roles", payload);
      await onRefresh();
      close();
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to save role.");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (role, value) => {
    const isActive = value === "active";
    try {
      await execReq.patch(`/rbac/roles/${role._id}/status`, { isActive });
      await onRefresh();
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to update role status.");
    }
  };

  const remove = async (role) => {
    try {
      await execReq.delete(`/rbac/roles/${role._id}`);
      setDeleteRole(null);
      await onRefresh();
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to deactivate role.");
    }
  };

  return (
    <Box>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}

        <DataTable
          loading={loading} error={loadError} onRetry={onRefresh} onRefresh={onRefresh} addBtn="Add Role" onAddClick={openCreate}
          minWidth={900}
          rows={roles}
          columns={[
            { field: "name", headerName: "Role Name", renderCell: (role) => <Typography fontWeight={700} textTransform="capitalize">{role.name}</Typography> },
            { field: "code", headerName: "Role Code" },
            { field: "description", headerName: "Description", nowrap: false, valueGetter: (role) => role.description || "—" },
            { field: "status", headerName: "Status", valueGetter: (role) => role.isActive !== false ? "Active" : "Inactive", renderCell: (role) => <Badge tone={role.isActive !== false ? "success" : "default"} label={role.isActive !== false ? "Active" : "Inactive"} /> },
          ]}
          actions={(role) => <>
            <IconButton onClick={() => openEdit(role)} size="small" aria-label={role.isSystemRole ? "Edit role status" : "Edit role"}><EditRoundedIcon fontSize="inherit" /></IconButton>
            {!role.isSystemRole && <IconButton onClick={() => setDeleteRole(role)} size="small" color="error" aria-label="Delete role"><DeleteRoundedIcon fontSize="inherit" /></IconButton>}
          </>}
        />
      <ConfirmDialog
        open={Boolean(deleteRole)}
        title="Delete role?"
        message={deleteRole ? `${deleteRole.name} will be deactivated. This can be changed later only in the database or by restoring its status.` : ""}
        danger
        confirmLabel="Delete"
        loading={saving}
        onClose={() => setDeleteRole(null)}
        onConfirm={() => remove(deleteRole)}
      />

      <Drawer
        anchor="right"
        open={open}
        onClose={close}
        PaperProps={{
          sx: {
            width: { xs: "100%", sm: 520 },
            p: 0,
            borderLeft: "1px solid",
            borderColor: "divider",
          },
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
          <Box sx={{ p: 2.25, borderBottom: "1px solid", borderColor: "divider", display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: 18 }}>
                {editing ? "Edit Role" : "Add Role"}
              </Typography>
              <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 13 }}>
                {editing ? "Update the existing role details." : "Create a new role."}
              </Typography>
            </Box>
            <IconButton onClick={close} size="small" aria-label="Close drawer">
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Box>

          <Box sx={{ flex: 1, overflowY: "auto", p: 2.5 }}>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Role Name"
                  value={form.name}
                  disabled={editing?.isSystemRole}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      name: e.target.value,
                      code: p.code || generateCode(e.target.value),
                    }))
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Role Code"
                  value={form.code}
                  disabled={editing?.isSystemRole}
                  onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                  placeholder="hr_manager"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Description"
                  multiline
                  minRows={4}
                  value={form.description}
                  disabled={editing?.isSystemRole}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe the purpose of this role."
                />
              </Grid>
              {/* <Grid item xs={12}><Typography fontWeight={700}>Permissions</Typography>{PERMISSION_MODULES.map(([module, label]) => <Stack key={module} direction="row" alignItems="center" spacing={1}><Typography sx={{ width: 130 }}>{label}</Typography>{[["read","View"],["create","Create"],["update","Edit"],["delete","Delete"]].map(([action, actionLabel]) => <label key={action}><input type="checkbox" checked={Boolean(form.permissions?.[module]?.[action])} onChange={(e) => setForm((p) => ({ ...p, permissions: { ...p.permissions, [module]: { ...p.permissions[module], [action]: e.target.checked } } }))} /> {actionLabel}</label>)}</Stack>)}</Grid> */}
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="Status"
                  value={form.isActive ? "active" : "inactive"}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.value === "active" }))}
                >
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="inactive">Inactive</MenuItem>
                </TextField>
              </Grid>
            </Grid>
          </Box>

          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, p: 2.25, borderTop: "1px solid", borderColor: "divider" }}>
            <Button onClick={close}>Cancel</Button>
            <Button variant="contained" onClick={submit} disabled={saving || !form.name.trim() || !form.code.trim()}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </Box>
        </Box>
      </Drawer>
    </Box>
  );
};

const Roles = () => {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true), [loadError, setLoadError] = useState("");

  const load = async () => { setLoading(true); setLoadError(""); try { const { data } = await execReq("/rbac/roles"); setRoles(data.data || []); } catch (err) { setLoadError(err?.response?.data?.message || "Unable to load roles."); } finally { setLoading(false); } };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  return <RoleEditor roles={roles} onRefresh={load} loading={loading} loadError={loadError} />;
};

export default Roles;
