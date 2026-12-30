import React, { useState } from "react";
import { Alert, Box, Container, Stack, Typography } from "@mui/material";
import { Button, Input } from "../../components/common/UI";
import execReq from "../../lib/execReq";
import { Link } from "react-router-dom";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!email.trim()) return setError("Email is required.");
    setLoading(true);
    try {
      const response = await execReq.post("/auth/forgot-password", { email: email.trim() });
      setMessage(response.data?.message || "If an account exists, a reset link will be sent.");
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to process the request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="xs" sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <Box component="form" onSubmit={submit} sx={{ width: "100%", p: 3, border: "1px solid", borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
        <Stack spacing={2}>
          <Typography variant="h5" fontWeight={700}>Forgot password</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          {message && <Alert severity="success">{message}</Alert>}
          <Input label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <Button type="submit" variant="primary" loading={loading}>Send reset link</Button>
          <Button component={Link} to="/" variant="ghost">Back to login</Button>
        </Stack>
      </Box>
    </Container>
  );
}
