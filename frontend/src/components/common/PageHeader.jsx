import React from "react";
import { Box, Stack, Typography } from "@mui/material";
import { Button } from "./UI";
export default function PageHeader({ title, description, actionLabel, onAction, actionIcon: Icon }) {
  if (!title && !(actionLabel && onAction)) return null;
  return <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "flex-start" }} justifyContent="space-between" gap={1.5} sx={{ mb: 2, flexShrink: 0 }}>
    {title && <Box><Typography component="h1" variant="h1">{title}</Typography>{description && <Typography variant="body2" sx={{ mt: 0.25 }}>{description}</Typography>}</Box>}
    {actionLabel && onAction && <Button variant="primary" onClick={onAction} startIcon={Icon ? <Icon /> : undefined}>{actionLabel}</Button>}
  </Stack>;
}
