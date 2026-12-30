import React, { useState } from "react";
import { Alert, Box, Container, Stack, Typography } from "@mui/material";
import { useParams, Link } from "react-router-dom";
import { Button, Input } from "../../components/common/UI";
import execReq from "../../lib/execReq";

export default function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password.length < 12) return setError("Password must be at least 12 characters.");
    if (password !== confirmPassword) return setError("Passwords do not match.");
    setLoading(true);
    try {
      const response = await execReq.put(`/auth/reset-password/${encodeURIComponent(token)}`, { password });
      setMessage(response.data?.message || "Password reset successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to reset password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="xs" sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <Box component="form" onSubmit={submit} sx={{ width: "100%", p: 3, border: "1px solid", borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
        <Stack spacing={2}>
          <Typography variant="h5" fontWeight={700}>Reset password</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          {message && <Alert severity="success">{message}</Alert>}
          <Input label="New password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          <Input label="Confirm password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
          <Button type="submit" variant="primary" loading={loading}>Reset password</Button>
          <Button component={Link} to="/" variant="ghost">Back to login</Button>
        </Stack>
      </Box>
    </Container>
  );
}
