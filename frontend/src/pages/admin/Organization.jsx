import { Button, Card, Input as TextField } from "../../components/common/UI";
import React, { useEffect, useState } from "react";
import { Box, CardContent, Grid, Stack, Typography, MenuItem } from "@mui/material";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import execReq from "../../lib/execReq";
import PageHeader from "../../components/common/PageHeader";
import { useNavigate } from "react-router-dom";

const Organization = () => {
  const [form, setForm] = useState({ name: "", legalName: "", code: "", industry: "", email: "", phone: "", website: "", address: "", timezone: "Asia/Kolkata" });
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    execReq("/admin/organization")
      .then(({ data }) => data.data && setForm((prev) => ({ ...prev, ...data.data })))
      .catch((error) => {
        setFeedback(error?.response?.status === 403
          ? "You need an admin, HR, or superadmin role and an active organization membership to manage organization settings."
          : error?.response?.data?.message || "Unable to load organization settings.");
      });
  }, []);

  const save = async () => {
    if (!form.name.trim() || !form.code.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setFeedback("Name, Code and a valid Email are required."); return; }
    if (form.phone && !/^(?:\+91[ -]?)?[6-9]\d{9}$/.test(form.phone)) { setFeedback("Phone must contain 10 digits."); return; }
    if (form.website && !/^(https?:\/\/)?[^\s.]+\.[^\s]+$/i.test(form.website)) { setFeedback("Enter a valid website URL."); return; }
    setSaving(true);
    try {
      await execReq.put("/admin/organization", { ...form, code: form.code.trim().toUpperCase() });
      setFeedback("Organization saved successfully.");
      setTimeout(() => navigate("/dashboard/admin/organizations"), 600);
    } catch (error) {
      setFeedback(error?.response?.status === 403
        ? "You need an admin, HR, or superadmin role and an active organization membership to save organization settings."
        : error?.response?.data?.message || "Unable to save organization settings.");
    } finally { setSaving(false); }
  };

  return (
    <Box>
      <PageHeader title="Organization" description="Manage company profile, contact details, and operational settings." />
      {feedback && <Typography variant="body2" color={feedback.includes("successfully") ? "success.main" : "error.main"} sx={{ mb: 2 }}>{feedback}</Typography>}
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Grid container spacing={2}>
            {[
              ["name", "Organization Name"],
              ["legalName", "Legal Name"],
              ["code", "Code"],
              ["industry", "Industry"],
              ["email", "Email"],
              ["phone", "Phone"],
              ["website", "Website"],
              ["timezone", "Timezone"]
            ].map(([key, label]) => (
              <Grid item xs={12} md={6} key={key}>
                <TextField fullWidth required={["name", "code", "email"].includes(key)} select={key === "timezone"} label={label} value={form[key]} onChange={(e) => setForm((p) => ({ ...p, [key]: key === "code" ? e.target.value.toUpperCase() : e.target.value }))}>{key === "timezone" ? ["Asia/Kolkata", "UTC", "America/New_York", "Europe/London", "Asia/Singapore"].map((tz) => <MenuItem key={tz} value={tz}>{tz}</MenuItem>) : null}</TextField>
              </Grid>
            ))}
            <Grid item xs={12}>
              <TextField fullWidth label="Address" multiline rows={4} value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
            </Grid>
          </Grid>
          <Stack direction="row" justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button variant="contained" startIcon={<SaveRoundedIcon />} onClick={save} disabled={saving}>{saving ? "Saving..." : "Save organization"}</Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Organization;
