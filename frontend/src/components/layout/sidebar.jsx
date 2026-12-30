import React, { useEffect, useState } from "react";
import { Box, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Tooltip, Typography, useMediaQuery } from "@mui/material";
import { DashboardOutlined, PeopleOutline, WorkOutline, EventOutlined, PaymentsOutlined, BeachAccessOutlined, CalendarMonthOutlined, FactCheckOutlined, DevicesOtherOutlined, ReceiptLongOutlined, SchoolOutlined, TrendingUpOutlined, FlagOutlined, AssessmentOutlined, HistoryOutlined, ScheduleOutlined, ForumOutlined, AdminPanelSettingsOutlined, LogoutOutlined, ChevronRight, SettingsOutlined, BusinessOutlined, CloseOutlined } from "@mui/icons-material";
import { useLocation, useNavigate } from "react-router-dom";
import { IconButton } from "../common/UI";
import Logo from "../comps/logo";
import useAuthStore from "../../strore/authStore";
import execReq from "../../lib/execReq";
import { colors } from "../../theme/designTokens";
const menu = [
  ["Dashboard", DashboardOutlined, "/dashboard", ["dashboard"]],
  ["Employees", PeopleOutline, "/dashboard/employees", ["employees"]],
  ["Projects", WorkOutline, "/dashboard/projects", ["projects"]],
  ["Attendance", EventOutlined, "/dashboard/attendance", ["attendance"]],
  ["Leave", CalendarMonthOutlined, "/dashboard/leave", ["leave"]],
  ["Leave Approvals", FactCheckOutlined, "/dashboard/leave/approvals", ["leave"]],
  ["Payroll", PaymentsOutlined, "/dashboard/payroll", ["payroll"]],
  ["Assets", DevicesOtherOutlined, "/dashboard/assets", ["assets"]],
  ["Expenses", ReceiptLongOutlined, "/dashboard/expenses", ["expenses"]],
  ["Onboarding", WorkOutline, "/dashboard/onboarding", ["onboarding"]],
  ["Training", SchoolOutlined, "/dashboard/training", ["training"]],
  [
    "Performance",
    TrendingUpOutlined,
    "/dashboard/performance",
    ["performance"],
  ],
  ["Goals", FlagOutlined, "/dashboard/goals", ["goals"]],
  // [
  //   "Communication",
  //   ForumOutlined,
  //   "/dashboard/communication",
  //   ["communication"],
  // ],
  // ["Admin", AdminPanelSettingsOutlined, "/dashboard/admin", ["users"]],
  ["Shifts", ScheduleOutlined, "/dashboard/enterprise/shifts", ["attendance"]],
  [
    "Leave Policies",
    BeachAccessOutlined,
    "/dashboard/enterprise/leave-policies",
    ["leave"],
  ],
  ["Reports", AssessmentOutlined, "/dashboard/reports", ["reports"]],
  ["Audit Logs", HistoryOutlined, "/dashboard/audit-logs", ["audit"]],
  // ["Departments", BusinessOutlined, "/dashboard/departments", ["departments"]],
  // ["Administration", AdminPanelSettingsOutlined, "/dashboard/admin", ["users", "roles"]],
  // ["Settings", SettingsOutlined, "/dashboard/settings", ["settings"]],
  ["Communication", ForumOutlined, "/dashboard/communication", ["communication"]],
];


const groups = { Dashboard: "MAIN MENU", Employees: "MAIN MENU", Departments: "MAIN MENU", Projects: "MAIN MENU", Attendance: "MAIN MENU", Leave: "MAIN MENU", "Leave Approvals": "MAIN MENU", Payroll: "MAIN MENU", Shifts: "LAYOUT", "Leave Policies": "LAYOUT", Assets: "CONTENT", Expenses: "CONTENT", Onboarding: "CONTENT", Training: "CONTENT", Performance: "CONTENT", Goals: "CONTENT", Reports: "PAGES", Administration: "PAGES", Communication: "PAGES", Settings: "WORKSPACE", "Audit Logs": "EXTRAS" };
const order = ["MAIN MENU", "LAYOUT", "CONTENT", "PAGES", "WORKSPACE", "EXTRAS"];
export default function Sidebar({ mobileOpen, onMobileClose, expanded, onMouseEnter, onMouseLeave }) {
  const mobile = useMediaQuery("(max-width:767px)"), navigate = useNavigate(), location = useLocation();
  const user = useAuthStore(state => state.user), logout = useAuthStore(state => state.logout);
  const [openGroups, setOpenGroups] = useState(() => new Set(order));
  const [rbacEnabled, setRbacEnabled] = useState(() => localStorage.getItem("hrms_rbac_enabled") === "true");
  useEffect(() => { onMobileClose(); const match = [...menu].reverse().find(([, , path]) => location.pathname === path || path !== "/dashboard" && location.pathname.startsWith(path)); if (match) setOpenGroups(current => new Set([...current, groups[match[0]]])); }, [location.pathname, onMobileClose]);
  useEffect(() => { let live = true; const sync = () => execReq("/settings").then(({ data }) => { if (live) { const enabled = data?.data?.rbacEnabled === true; setRbacEnabled(enabled); localStorage.setItem("hrms_rbac_enabled", String(enabled)); } }).catch(() => {}); sync(); window.addEventListener("hrms-rbac-updated", sync); return () => { live = false; window.removeEventListener("hrms-rbac-updated", sync); }; }, []);
  const role = String(user?.role?.code || user?.role?.name || user?.role || "employee").toLowerCase();
  const hardRestricted = { Administration: ["superadmin", "super_admin", "admin", "hr"], "Audit Logs": ["superadmin", "super_admin", "admin", "hr"] };
  const hasRead = module => module === "assets" && !["admin", "hr", "superadmin", "super_admin"].includes(role) ? false : !rbacEnabled || ["admin", "superadmin", "super_admin"].includes(role) || user?.rolePermissions?.[module]?.read === true;
  const items = menu.filter(([label, , , modules]) => modules.some(hasRead) && (!hardRestricted[label] || hardRestricted[label].includes(role)) && (label !== "Leave Approvals" || ["superadmin", "super_admin", "admin", "hr", "manager"].includes(role)));
  const wide = mobile || expanded;
  const active = path => location.pathname === path || path !== "/dashboard" && location.pathname.startsWith(path);
  const go = path => { navigate(path); if (mobile) onMobileClose(); };
  const exit = async () => { await execReq.post("/auth/logout").catch(() => {}); logout(); navigate("/", { replace: true }); };
  const contents = <><Box sx={{ height: 64, display: "flex", alignItems: "center", justifyContent: wide ? "space-between" : "center", px: wide ? 1.5 : 0, flexShrink: 0, borderBottom: "1px solid " + colors.border }}><Logo open={wide} />{mobile && <IconButton aria-label="Close navigation" onClick={onMobileClose}><CloseOutlined fontSize="small" /></IconButton>}</Box>
    {wide && <Box sx={{ px: 2, py: 1.25, borderBottom: "1px solid " + colors.border }}><Typography noWrap sx={{ fontSize: 12, fontWeight: 600, color: colors.textPrimary }}>{user?.organization?.name || "Your organization"}</Typography><Typography variant="caption">Workspace</Typography></Box>}
    <Box className="sidebar-navigation" component="nav" aria-label="Primary navigation" sx={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", px: 1, py: 1 }}>{order.map(group => { const rows = items.filter(item => groups[item[0]] === group); if (!rows.length) return null; const visible = !wide || openGroups.has(group); return <React.Fragment key={group}>{wide && <Typography component="button" type="button" aria-expanded={visible} onClick={() => setOpenGroups(current => { const next = new Set(current); if (next.has(group)) next.delete(group); else next.add(group); return next; })} sx={{ display: "flex", width: "100%", justifyContent: "space-between", bgcolor: "transparent", border: 0, cursor: "pointer", px: 1.5, py: 1, fontSize: 10, fontWeight: 600, color: colors.textMuted, letterSpacing: ".05em" }}>{group}<ChevronRight sx={{ fontSize: 15, transform: visible ? "rotate(90deg)" : "none" }} /></Typography>}<List disablePadding sx={{ display: visible ? undefined : "none" }}>{rows.map(([label, Icon, path]) => <Tooltip key={path} title={wide ? "" : label} placement="right"><ListItemButton aria-label={label} aria-current={active(path) ? "page" : undefined} onClick={() => go(path)} sx={{ minHeight: 38, px: 1.25, gap: 1.25, borderRadius: "4px", color: active(path) ? colors.primaryText : colors.textMuted, bgcolor: active(path) ? colors.primarySoft : "transparent", borderLeft: "3px solid", borderLeftColor: active(path) ? colors.primary : "transparent", "&:hover": { bgcolor: colors.hover } }}><ListItemIcon sx={{ minWidth: 20, color: "inherit" }}><Icon sx={{ fontSize: 18 }} /></ListItemIcon>{wide && <ListItemText primary={label} primaryTypographyProps={{ fontSize: 13, fontWeight: active(path) ? 600 : 500, noWrap: true }} />}</ListItemButton></Tooltip>)}</List></React.Fragment>; })}</Box>
    <Box sx={{ flexShrink: 0, borderTop: "1px solid " + colors.border, p: 1 }}><Tooltip title={wide ? "" : "Logout"} placement="right"><ListItemButton aria-label="Logout" onClick={exit} sx={{ minHeight: 38, px: 1.25, gap: 1.25 }}><ListItemIcon sx={{ minWidth: 20, color: colors.textMuted }}><LogoutOutlined sx={{ fontSize: 18 }} /></ListItemIcon>{wide && <ListItemText primary="Logout" primaryTypographyProps={{ fontSize: 13 }} />}</ListItemButton></Tooltip></Box></>;
  if (mobile) return <Drawer open={mobileOpen} onClose={onMobileClose} PaperProps={{ sx: { width: 240, bgcolor: colors.sidebar, display: "flex", flexDirection: "column" } }}>{contents}</Drawer>;
  return <Box data-ui="sidebar" onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} sx={{ position: "fixed", left: 0, top: 0, bottom: 0, width: expanded ? 240 : 64, zIndex: 1200, display: "flex", flexDirection: "column", bgcolor: colors.sidebar, borderRight: "1px solid " + colors.border, overflow: "hidden", transition: "width 160ms ease" }}>{contents}</Box>;
}
