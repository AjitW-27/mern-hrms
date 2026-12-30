import React, { useEffect, useRef, useState } from "react";
import { Alert, Avatar, Box, Card, CardContent, Divider, Grid, Stack, Typography, Button as MuiButton } from "@mui/material";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import PageHeader from "../../components/common/PageHeader";
import { Input } from "../../components/common/UI";
import execReq from "../../lib/execReq";
import useAuthStore from "../../strore/authStore";

const valueOrDash = (value) => value || "\u2014";

export default function ProfileSettings() {
  const setAuth = useAuthStore((state) => state.setAuth);
  const storedUser = useAuthStore((state) => state.user);
  const fileRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", mobileNo: "" });
  const [profile, setProfile] = useState({});
  const [employee, setEmployee] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [removePhoto, setRemovePhoto] = useState(false);

  useEffect(() => {
    execReq("/auth/profile")
      .then(({ data }) => {
        const user = data?.user || storedUser || {};
        setProfile(user);
        setEmployee(data?.employee || null);
        setForm({ name: user.name || "", mobileNo: user.mobileNo || "" });
        setPhotoPreview(user.avatar || data?.employee?.avatar || "");
      })
      .catch((err) => setError(err?.response?.data?.message || "Unable to load your profile."))
      .finally(() => setLoading(false));
  }, [storedUser]);

  useEffect(() => () => {
    if (photoPreview.startsWith("blob:")) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const selectPhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Photo must be JPG, PNG, or WebP.");
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Photo must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }
    setError("");
    setRemovePhoto(false);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const save = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const body = new FormData();
      body.append("name", form.name);
      body.append("mobileNo", form.mobileNo);
      if (photoFile) body.append("avatar", photoFile);
      if (removePhoto) body.append("removePhoto", "true");
      const { data } = await execReq.put("/auth/profile", body, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const user = { ...storedUser, ...data.user };
      setAuth({ user, token: useAuthStore.getState().token || localStorage.getItem("hrms_token") || localStorage.getItem("token") });
      setProfile(user);
      setPhotoFile(null);
      setRemovePhoto(false);
      setPhotoPreview(user.avatar || "");
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to update your profile.");
    } finally {
      setSaving(false);
    }
  };

  const roleLabel = profile.role?.name || profile.role?.code || profile.role || "Employee";
  const address = employee?.address || {};
  const emergency = employee?.emergencyContact || {};

  return (
    <Box sx={{ p: { xs: 1.5, md: 2.5 }, maxWidth: 1100 }}>
      <PageHeader title="My Profile" description="View your job details and update your safe account fields." />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      <Grid container spacing={2}>
        <Grid item xs={12} md={3}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: 3, textAlign: "center" }}>
              <Avatar src={removePhoto ? "" : photoPreview} alt={form.name} sx={{ width: 112, height: 112, mx: "auto", mb: 2, fontSize: 36 }}>
                {form.name?.slice(0, 1)?.toUpperCase()}
              </Avatar>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>{valueOrDash(form.name)}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{roleLabel}</Typography>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={selectPhoto} />
              <Stack spacing={1}>
                <MuiButton variant="outlined" startIcon={<PhotoCameraOutlinedIcon />} onClick={() => fileRef.current?.click()} disabled={loading || saving}>
                  Change photo
                </MuiButton>
                <MuiButton color="error" startIcon={<DeleteOutlineOutlinedIcon />} onClick={() => { setRemovePhoto(true); setPhotoFile(null); setPhotoPreview(""); }} disabled={loading || saving || (!photoPreview && !profile.avatar)}>
                  Remove
                </MuiButton>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>JPG, PNG or WebP \u00b7 max 2 MB</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={9}>
          <Card>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="flex-start">
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Personal</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}><Input fullWidth size="small" label="Full name" value={form.name} disabled={loading} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} /></Grid>
                    <Grid item xs={12} sm={6}><Input fullWidth size="small" label="Gender" value={valueOrDash(employee?.gender)} disabled /></Grid>
                    <Grid item xs={12} sm={6}><Input fullWidth size="small" label="Marital status" value={valueOrDash(employee?.maritalStatus)} disabled /></Grid>
                    <Grid item xs={12} sm={6}><Input fullWidth size="small" label="Nationality" value={valueOrDash(employee?.nationality)} disabled /></Grid>
                  </Grid>
                </Box>
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Contact</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}><Input fullWidth size="small" label="Email" value={profile.email || ""} disabled /></Grid>
                <Grid item xs={12} sm={6}><Input fullWidth size="small" label="Mobile number" value={form.mobileNo} disabled={loading} onChange={(event) => setForm((current) => ({ ...current, mobileNo: event.target.value }))} /></Grid>
              </Grid>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Address</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12}><Input fullWidth size="small" label="Street" value={valueOrDash(address.street)} disabled /></Grid>
                <Grid item xs={12} sm={4}><Input fullWidth size="small" label="City" value={valueOrDash(address.city)} disabled /></Grid>
                <Grid item xs={12} sm={4}><Input fullWidth size="small" label="State" value={valueOrDash(address.state)} disabled /></Grid>
                <Grid item xs={12} sm={4}><Input fullWidth size="small" label="PIN code" value={valueOrDash(address.pincode)} disabled /></Grid>
              </Grid>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Emergency contact</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}><Input fullWidth size="small" label="Name" value={valueOrDash(emergency.name)} disabled /></Grid>
                <Grid item xs={12} sm={4}><Input fullWidth size="small" label="Relationship" value={valueOrDash(emergency.relation)} disabled /></Grid>
                <Grid item xs={12} sm={4}><Input fullWidth size="small" label="Phone" value={valueOrDash(emergency.phone)} disabled /></Grid>
              </Grid>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Job details</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}><Input fullWidth size="small" label="Employee ID" value={valueOrDash(employee?.employeeId)} disabled /></Grid>
                <Grid item xs={12} sm={4}><Input fullWidth size="small" label="Department" value={valueOrDash(employee?.department)} disabled /></Grid>
                <Grid item xs={12} sm={4}><Input fullWidth size="small" label="Designation" value={valueOrDash(employee?.designation)} disabled /></Grid>
              </Grid>
              <Stack direction="row" justifyContent="flex-end" sx={{ mt: 3 }}>
                <MuiButton variant="contained" startIcon={<SaveRoundedIcon />} onClick={save} disabled={loading || saving || !form.name.trim()}>
                  {saving ? "Saving..." : "Save profile"}
                </MuiButton>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
