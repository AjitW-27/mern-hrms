import React, { useEffect, useState } from "react";
import { Alert, Box, Container, Stack, Typography } from "@mui/material";
import { Link, useParams } from "react-router-dom";
import { Button } from "../../components/common/UI";
import execReq from "../../lib/execReq";

export default function VerifyEmail() {
  const { token } = useParams();
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Verifying your email...");

  useEffect(() => {
    let alive = true;
    execReq(`/auth/verify-email/${encodeURIComponent(token)}`)
      .then((response) => {
        if (!alive) return;
        setStatus("success");
        setMessage(response.data?.message || "Email verified.");
      })
      .catch((error) => {
        if (!alive) return;
        setStatus("error");
        setMessage(error?.response?.data?.message || "Unable to verify this email.");
      });
    return () => { alive = false; };
  }, [token]);

  return (
    <Container maxWidth="xs" sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <Box sx={{ width: "100%", p: 3, border: "1px solid", borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
        <Stack spacing={2}>
          <Typography variant="h5" fontWeight={700}>Email verification</Typography>
          <Alert severity={status === "loading" ? "info" : status === "success" ? "success" : "error"}>{message}</Alert>
          <Button component={Link} to="/" variant="primary">Back to login</Button>
        </Stack>
      </Box>
    </Container>
  );
}
