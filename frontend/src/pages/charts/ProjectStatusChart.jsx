import { Skeleton } from "../../components/common/UI";
import React from "react";
import { Box, Typography } from "@mui/material";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  ChartCard,
  ChartHeading,
  ChartTooltip,
  useChartTheme,
} from "../../components/common/ChartComponents";

const ProjectStatusChart = ({ data, loading }) => {
  const c = useChartTheme();
  const total = data?.reduce((sum, item) => sum + item.value, 0) || 0;
  const colors = [c.primary, c.success, c.secondary, c.warning, c.error];
  return (
    <ChartCard tone="emerald">
      <ChartHeading title="Project Status" subtitle="All projects overview" />
      {loading ? (
        <Skeleton
          variant="circular"
          width={150}
          height={150}
          sx={{ bgcolor: "action.hover", mx: "auto" }}
        />
      ) : !data?.length ? (
        <Box
          display="flex"
          alignItems="center"
          justifyContent="center"
          height={200}
        >
          <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
            No project data yet
          </Typography>
        </Box>
      ) : (
        <>
          <Box position="relative" width={160} height={160} mx="auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  innerRadius={50}
                  outerRadius={72}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {data.map((_, index) => (
                    <Cell key={index} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip valueSuffix=" projects" />} />
              </PieChart>
            </ResponsiveContainer>
            <Box
              sx={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                textAlign: "center",
              }}
            >
              <Typography
                sx={{
                  fontSize: 22,
                  fontWeight: 600,
                  color: "text.primary",
                  lineHeight: 1,
                }}
              >
                {total}
              </Typography>
              <Typography sx={{ fontSize: 10, color: "text.secondary" }}>
                Projects
              </Typography>
            </Box>
          </Box>
          <Box display="flex" flexDirection="column" gap={0.8} mt={2}>
            {data.map((item, index) => (
              <Box
                key={item.name}
                display="flex"
                justifyContent="space-between"
                alignItems="center"
              >
                <Box display="flex" alignItems="center" gap={0.8}>
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: colors[index % colors.length],
                    }}
                  />
                  <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                    {item.name}
                  </Typography>
                </Box>
                <Typography
                  sx={{ fontSize: 12, color: "text.primary", fontWeight: 600 }}
                >
                  {item.value}
                </Typography>
              </Box>
            ))}
          </Box>
        </>
      )}
    </ChartCard>
  );
};
export default ProjectStatusChart;
