import React, { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Area,
  AreaChart,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarMonthOutlined,
  GroupsOutlined,
  TrendingUpOutlined,
  AssignmentTurnedInOutlined,
  LayersOutlined,
  MoreHorizOutlined,
  CheckCircleOutline,
  HighlightOffOutlined,
  AccessTimeOutlined,
  DescriptionOutlined,
  DownloadOutlined,
  PeopleOutline,
  PersonAddAlt,
  PaymentsOutlined,
  RefreshOutlined,
  ScheduleOutlined,
  TaskAlt,
  WorkOutline,
  AutoAwesomeOutlined,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import {
  Avatar,
  Badge,
  Button,
  Card,
  DatePicker,
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../components/common/UI";
import useAuthStore from "../../strore/authStore";
import execReq from "../../lib/execReq";
import { fetchCollection } from "../../lib/collections";
import { downloadBlob } from "../../lib/exportUtils";
import { colors } from "../../theme/designTokens";
import "./dashboard.css";

const showRecruitmentFunnel = import.meta.env.VITE_SHOW_RECRUITMENT_FUNNEL === "true";
const showRecentActivity = import.meta.env.VITE_SHOW_RECENT_ACTIVITY === "true";
const showClockCard = import.meta.env.VITE_SHOW_CLOCK_CARD === "true";

const localDate = (value = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (type) => parts.find((item) => item.type === type)?.value || "";
  return `${part("year")}-${part("month")}-${part("day")}`;
};
const dateLabel = (value) =>
  value ? new Date(value).toLocaleDateString("en-GB") : "—";
const nameOf = (value) =>
  typeof value === "object"
    ? value?.fullName || value?.name || "Unassigned"
    : value || "Unassigned";
const idOf = (value) => String(value?._id || value?.id || value || "");
const palette = [
  colors.primary,
  colors.info,
  colors.success,
  colors.warning,
  colors.purple,
  colors.textLight,
];
const chartTeal = ["var(--chart1)", "var(--chart2)", "var(--chart3)", "var(--chart4)", "var(--chart5)"];
const statusColors = ["var(--primary)", "var(--info)", "var(--success)", "var(--warning)"];
const percent = (value, total) => total > 0 ? Math.round(Number(value || 0) / total * 100) : 0;
function MetricList({ items, total, onSelect, variant = "" }) {
  return <div className={`visual-metrics ${variant}`}>
    {items.map((item, index) => <button key={item.name} type="button" className="visual-metrics__row" onClick={() => onSelect?.(item)} disabled={!onSelect}>
      <i style={{ background: item.color || chartTeal[index % chartTeal.length] }} />
      <span>{item.name}</span><strong>{item.value}</strong>
      {total !== undefined && <em>{percent(item.value, total)}%</em>}
    </button>)}
  </div>;
}
function DashboardCard({ title, children, footer, loading, error, retry, headerSlot }) {
  return (
    <Card className="dashboard-card">
      <div className="dashboard-card__header">
        <span className="dashboard-card__icon" aria-hidden="true"><LayersOutlined fontSize="small" /></span>
        <h2>{title}</h2>{headerSlot && <div className="dashboard-card__header-slot">{headerSlot}</div>}
      </div>
      <div className="dashboard-card__body">
        {loading ? (
          <Skeleton variant="rectangular" height={220} />
        ) : error ? (
          <ErrorState error={error} onRetry={retry} />
        ) : (
          children
        )}
      </div>
      {footer && <div className="dashboard-card__footer">{footer}</div>}
    </Card>
  );
}
function ChartEmptyPreview({ kind = "bars", hint = "Data will appear when available." }) {
  return <div className={`chart-empty-preview chart-empty-preview--${kind}`} aria-label="No data yet">
    <div className="chart-empty-preview__graphic" aria-hidden="true">
      {kind === "donut" ? <span className="chart-empty-preview__donut" /> : kind === "line" ? <svg viewBox="0 0 260 100"><path d="M4 82 C45 38 62 64 94 48 S150 24 178 48 S220 35 256 14" /></svg> : kind === "funnel" ? [78, 64, 50, 36].map((width, index) => <i key={index} style={{ width: `${width}%` }} />) : [36, 58, 78, 48].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
    </div><span className="chart-empty-preview__pill">No data yet</span><small>{hint}</small>
  </div>;
}
function Legend({ items, className = "", onSelect }) {
  return (
    <div className={`legend ${className}`}>
      {items.map((item, index) => (
        <button type="button" className="legend__item" key={item.name} onClick={() => onSelect?.(item)} disabled={!onSelect}>
          <i style={{ background: item.color || palette[index] }} />
          <span className="legend__label">{item.name}</span>
          <b className="legend__count">{item.detail ?? item.value}</b>
        </button>
      ))}
    </div>
  );
}
function DonutChart({ data, total, centerLabel, emptyText = "No data yet", onSelect }) {
  const populated = data.filter((item) => item.value > 0),
    count = populated.reduce((sum, item) => sum + item.value, 0);
  if (!populated.length) return <ChartEmptyPreview kind="donut" hint={emptyText} />;
  return (
    <div className="chart-with-legend" aria-label={`${centerLabel}: ${total}`}>
      <div className="donut-chart">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={populated}
              dataKey="value"
              innerRadius="62%"
              outerRadius="86%"
              paddingAngle={3}
              stroke="none"
            >
              {populated.map((item, index) => (
                <Cell key={item.name} fill={item.color || palette[index]} onClick={() => onSelect?.(item)} style={{ cursor: onSelect ? "pointer" : "default" }} />
              ))}
            </Pie>
            <Tooltip formatter={(value, name) => [`${value}`, name]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-chart__center">
          <strong>{total}</strong>
          <span>{centerLabel}</span>
        </div>
      </div>
      <Legend
        className="legend--donut"
        onSelect={onSelect}
        items={populated.map((item) => ({
          ...item,
          detail: `${item.value} · ${Math.round((item.value / count) * 100)}%`,
        }))}
      />
      <span className="sr-only">
        {populated.map((item) => `${item.name}: ${item.value}`).join(", ")}
      </span>
    </div>
  );
}
function HeadcountChart({ data, onSelect }) {
  const total = data.reduce((sum, item) => sum + Number(item.value || 0), 0);
  if (!total) return <ChartEmptyPreview hint="Department data will appear when employees are added." />;
  const rows = data.filter(item => Number(item.value) > 0).map((item, index) => ({ ...item, color: chartTeal[index % chartTeal.length] }));
  return <div className="headcount-visual">
    <div className="headcount-visual__ring" style={{ "--progress": "100%" }}>
      <span className="headcount-visual__icon"><GroupsOutlined /></span><strong>{total}</strong><small>Employees</small>
    </div>
    <MetricList items={rows} onSelect={onSelect} />
  </div>;
}
function EmployeeStatusVisual({ data, onSelect }) {
  const total = data.reduce((sum, item) => sum + Number(item.value || 0), 0);
  if (!total) return <ChartEmptyPreview kind="donut" hint="Employment data will appear when available." />;
  const items = data.map((item, index) => ({ ...item, color: statusColors[index] }));
  return <div className="employee-status-visual">
    <div className="employee-status-visual__chart">
      <ResponsiveContainer width="100%" height={240}>
        <PieChart><Pie data={items.filter(item => item.value > 0)} dataKey="value" innerRadius="62%" outerRadius="89%" paddingAngle={1} stroke="var(--card-bg)" strokeWidth={2}>
          {items.filter(item => item.value > 0).map(item => <Cell key={item.name} fill={item.color} onClick={() => onSelect?.(item)} style={{cursor: onSelect ? "pointer" : "default"}} />)}
        </Pie><Tooltip formatter={(value, name) => [`${value} employees (${percent(value, total)}%)`, name]} /></PieChart>
      </ResponsiveContainer>
      <div className="employee-status-visual__center"><strong>{total}</strong><span>Employees</span></div>
    </div>
    <MetricList items={items} total={total} onSelect={onSelect} variant="visual-metrics--status" />
  </div>;
}
function RecruitmentVisual({ data, onSelect }) {
  const colors = ["var(--chart1)", "var(--chart2)", "var(--chart3)", "var(--chart5)"];
  if (!data.some(item => item.value > 0)) return <ChartEmptyPreview kind="funnel" hint="Recruitment stages will appear when available." />;
  const max = Math.max(...data.map(item => Number(item.value || 0)), 1);
  return <div className="recruitment-visual">
    <div className="recruitment-visual__funnel">{data.map((item, index) => <button key={item.name} type="button" className="recruitment-visual__segment" onClick={() => onSelect(item)} style={{"--segment-color": colors[index], width: `${Math.max(32, 100 - index * 19)}%`}} title={`${item.name}: ${item.value}`}><strong>{item.value}</strong></button>)}</div>
    <MetricList items={data.map((item,index) => ({...item, color: colors[index]}))} onSelect={onSelect} />
  </div>;
}
function GaugeChart({ entries, label, value }) {
  const active = entries.filter((item) => item.value > 0);
  const graph = active.length
    ? active
    : [{ name: "No data", value: 1, color: colors.border }];
  return (
    <>
      <div className="gauge-chart" aria-label={`${label}: ${value}`}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={graph}
              dataKey="value"
              startAngle={180}
              endAngle={0}
              cx="50%"
              cy="83%"
              innerRadius="66%"
              outerRadius="94%"
              cornerRadius={7}
              paddingAngle={2}
              stroke="none"
            >
              {graph.map((item) => (
                <Cell key={item.name} fill={item.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="gauge-chart__center">
          <strong>{value}</strong>
          <span>{label}</span>
        </div>
      </div>
      <Legend className="legend--gauge" items={entries} />
    </>
  );
}
function StatCard({ title, value, Icon, onClick, loading }) {
  return (
    <Card
      className="kpi-card"
      component="button"
      onClick={onClick}
      aria-label={`View ${title}`}
    >
      <div className="kpi-card__top">
        <span>{title}</span>
        <i>
          <Icon />
        </i>
      </div>
      {loading ? (
        <Skeleton width="54%" height={36} />
      ) : (
        <strong>{value ?? "—"}</strong>
      )}
      <span className="kpi-card__link">
        View Details <span aria-hidden="true">→</span>
      </span>
    </Card>
  );
}

export default function SmartDashboard() {
  const user = useAuthStore((state) => state.user),
    navigate = useNavigate();
  const role = String(
    user?.role?.code || user?.role || "employee",
  ).toLowerCase();
  const privileged = ["admin", "hr", "superadmin", "super_admin"].includes(
    role,
  );
  const canRead = useCallback(
    (module) =>
      user?.rolePermissions
        ? user.rolePermissions[module]?.read === true
        : privileged,
    [user, privileged],
  );
  const [resources, setResources] = useState({}),
    [attendanceDate, setAttendanceDate] = useState(localDate());
  const load = useCallback(async () => {
    const requests = {
      summary: () => execReq("/dashboard/summary").then((r) => r.data),
    };
    if (canRead("employees"))
      requests.employees = () => fetchCollection("/employees");
    if (canRead("projects"))
      requests.projects = () => fetchCollection("/projects");
    if (canRead("attendance"))
      requests.attendance = () =>
        fetchCollection("/attendance", { date: attendanceDate });
    if (canRead("performance"))
      requests.performance = () => fetchCollection("/performance");
    if (canRead("recruitment")) {
      requests.jobs = () => fetchCollection("/enterprise/recruitment/jobs");
      requests.candidates = () => fetchCollection("/enterprise/recruitment/candidates");
      requests.interviews = () => fetchCollection("/enterprise/recruitment/interviews");
    }
    setResources((previous) =>
      Object.fromEntries(
        Object.keys(requests).map((key) => [
          key,
          { ...previous[key], loading: true, error: "" },
        ]),
      ),
    );
    await Promise.allSettled(
      Object.entries(requests).map(async ([key, request]) => {
        try {
          const data = await request();
          setResources((prev) => ({
            ...prev,
            [key]: { data, loading: false },
          }));
        } catch (error) {
          setResources((prev) => ({
            ...prev,
            [key]: {
              loading: false,
              error:
                error?.response?.data?.message || "Unable to load this widget.",
            },
          }));
        }
      }),
    );
  }, [attendanceDate, canRead]);
  useEffect(() => {
    load();
  }, [load]);
  const summary = resources.summary?.data || {},
    k = summary.kpis || {},
    charts = summary.charts || {},
    feed = summary.feed || {};
  const employees = resources.employees?.data || [],
    projects = resources.projects?.data || [],
    punches = resources.attendance?.data || [];
  const tasks = projects.flatMap((project) =>
    (project.tasks || []).map((task) => ({
      ...task,
      projectName: project.name,
    })),
  );
  const departments = charts.departmentDistribution || [];
  const status = ["Fulltime", "Part-time", "Contract", "Intern"].map(
    (name, index) => ({
      name,
      value: employees.filter((employee) =>
        new RegExp(name.replace("-", "[- ]?"), "i").test(
          employee.employmentType || "",
        ),
      ).length,
      color: statusColors[index],
    }),
  );
  const attendance = [
    ["Present", colors.success],
    ["Late", colors.warning],
    ["Permission", colors.info],
    ["Absent", colors.danger],
  ].map(([name, color]) => ({
    name,
    color,
    value: punches.filter(
      (row) => String(row.status).toLowerCase() === name.toLowerCase(),
    ).length,
  }));
  const taskEntries = [
    ["Ongoing", colors.primary],
    ["On Hold", colors.info],
    ["Overdue", colors.danger],
    ["Completed", colors.success],
  ].map(([name, color]) => ({
    name,
    color,
    value: tasks.filter((task) =>
      name === "Completed"
        ? task.status === "Done"
        : name === "Overdue"
          ? task.dueDate &&
            new Date(task.dueDate) < new Date() &&
            task.status !== "Done"
          : name === "On Hold"
            ? task.status === "Blocked"
            : task.status !== "Done" &&
              task.status !== "Blocked" &&
              !(task.dueDate && new Date(task.dueDate) < new Date()),
    ).length,
  }));
  const priorities = ["High", "Medium", "Low"].map((name) => ({
    name,
    value: projects.filter(
      (project) =>
        String(project.priority).toLowerCase() === name.toLowerCase(),
    ).length,
  }));
  const projectStatus = [["Ongoing", "In Progress", "var(--accent)"], ["On Hold", "On Hold", "var(--yellow)"], ["Overdue", "Delayed", "var(--red)"], ["Completed", "Completed", "var(--blue)"]].map(([name, status, color]) => ({ name, status, color, value: projects.filter(project => String(project.status).toLowerCase() === status.toLowerCase()).length }));
  const invoices = summary.invoices || [];
  const invoiceData = ["Paid", "Pending", "Overdue"].map((name, index) => ({
    name,
    color: [colors.success, colors.warning, colors.danger][index],
    value: invoices.filter(
      (invoice) => String(invoice.status).toLowerCase() === name.toLowerCase(),
    ).length,
  }));
  const invoiceAmount = invoices.reduce(
    (sum, invoice) => sum + Number(invoice.amount || 0),
    0,
  );
  const performer = (resources.performance?.data || [])
    .filter((item) => Number.isFinite(item.score))
    .sort((a, b) => b.score - a.score)[0];
  const performerEmployee =
    performer &&
    (typeof performer.employee === "object"
      ? performer.employee
      : employees.find(
          (employee) => idOf(employee) === idOf(performer.employee),
        ));
  const topPerformers = (resources.performance?.data || [])
    .map((item) => ({
      ...item,
      employee:
        typeof item.employee === "object"
          ? item.employee
          : employees.find((employee) => idOf(employee) === idOf(item.employee)),
    }))
    .filter((item) => item.employee && Number.isFinite(Number(item.score)))
    .sort((a, b) => Number(b.score) - Number(a.score))
    .slice(0, 3);
  const jobs = resources.jobs?.data || [], candidates = resources.candidates?.data || [], interviews = resources.interviews?.data || [];
  const recruitment = [
    { name: "Openings", value: jobs.filter(job => job.status === "Open").reduce((sum, job) => sum + Number(job.openings || 0), 0), type: "jobs", field: "status", filter: "Open" },
    { name: "Applicants", value: candidates.length, type: "candidates", field: "stage", filter: "" },
    { name: "Interviewed", value: candidates.filter(candidate => /interview/i.test(candidate.stage || "")).length || interviews.length, type: "candidates", field: "stage", filter: "Interview" },
    { name: "Hired", value: candidates.filter(candidate => candidate.stage === "Hired").length, type: "candidates", field: "stage", filter: "Hired" },
  ];
  const sales = charts.salesOverview || charts.sales || [];
  const stats = [
    [
      "Attendance Overview",
      k.todayPresent === undefined
        ? undefined
        : `${k.todayPresent}/${k.totalEmployees ?? 0}`,
      ScheduleOutlined,
      "/dashboard/attendance",
    ],
    ["Active Projects", k.activeProjects, WorkOutline, "/dashboard/projects"],
    [
      "Total Employees",
      k.totalEmployees,
      PeopleOutline,
      "/dashboard/employees",
    ],
    [
      "Project Tasks",
      resources.projects?.data ? tasks.length : undefined,
      TaskAlt,
      "/dashboard/projects",
    ],
    [
      "Pending Leave Requests",
      k.pendingLeaves,
      CalendarMonthOutlined,
  GroupsOutlined,
  TrendingUpOutlined,
  AssignmentTurnedInOutlined,
  LayersOutlined,
  MoreHorizOutlined,
  CheckCircleOutline,
  HighlightOffOutlined,
  AccessTimeOutlined,
  DescriptionOutlined,
      "/dashboard/leave",
    ],
    [
      "Departments",
      k.totalDepartments,
      PeopleOutline,
      "/dashboard/departments",
    ],
    ["Payroll Summary", k.totalPayroll, PaymentsOutlined, "/dashboard/payroll"],
    [
      "New Hires This Month",
      k.newJoineesThisMonth,
      PersonAddAlt,
      "/dashboard/employees",
    ],
  ];
  const person = (employee) => (
    <>
      <Avatar src={employee?.avatar} name={employee?.fullName} />
      <div className="list-copy">
        <strong>{employee?.fullName || "Employee"}</strong>
        <small>{employee?.designation || "Team member"}</small>
      </div>
    </>
  );
  const drill = (type, field, value) => navigate(`/dashboard/drilldown?type=${encodeURIComponent(type)}&field=${encodeURIComponent(field)}&value=${encodeURIComponent(value)}`);
  const action = (label, path) => (
    <Button variant="outline" fullWidth onClick={() => navigate(path)}>
      {label}
    </Button>
  );
  const exportSnapshot = () =>
    downloadBlob(
      new Blob(
        [
          JSON.stringify(
            { exportedAt: new Date().toISOString(), ...summary },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      "hrms-dashboard.json",
    );
  return (
    <div className="smart-dashboard">
      <header className="dashboard-page-header">
        <div>
        
          <h1>Dashboard</h1>
          <p>Workforce health, projects, and daily operations at a glance.</p>
        </div>
        <div className="dashboard-actions">
          <Button
            variant="outline"
            startIcon={<DownloadOutlined />}
            onClick={exportSnapshot}
          >
            Export
          </Button>
          <DatePicker
            aria-label="Attendance date"
            value={attendanceDate}
            onChange={(event) => setAttendanceDate(event.target.value)}
          />
          <Button
            variant="outline"
            startIcon={<RefreshOutlined />}
            onClick={load}
          >
            Refresh
          </Button>
        </div>
      </header>
      <Card className="smart-welcome">
        <Avatar src={user?.avatar} name={user?.name} />
        <div className="smart-welcome-copy">
          <h2>Good to see you, {user?.name || "there"}.</h2>
          <p>
            <button onClick={() => navigate("/dashboard/leave")}>
              {k.pendingLeaves ?? 0} pending leave requests
            </button>
          </p>
        </div>
        <div className="welcome-actions">
          <Button
            variant="outline"
            onClick={() =>
              navigate("/dashboard/communication", {
                state: { tab: "meetings" },
              })
            }
          >
            Add Schedule
          </Button>
          <Button
            variant="primary"
            onClick={() => navigate("/dashboard/leave")}
          >
            Add Requests
          </Button>
        </div>
      </Card>
      {resources.summary?.error && (
        <ErrorState error={resources.summary.error} onRetry={load} />
      )}
      <section className="kpi-grid">
        {stats.map(([title, value, Icon, path]) => (
          <StatCard
            key={title}
            title={title}
            value={value}
            Icon={Icon}
            loading={resources.summary?.loading}
            onClick={() => navigate(path)}
          />
        ))}
      </section>
      <section className="dashboard-grid dashboard-grid--pair">
        <DashboardCard
          title="Headcount"
          loading={resources.summary?.loading}
          footer={action("View All Employees", "/dashboard/employees")}
        >
          <HeadcountChart data={departments} onSelect={(item) => drill("employees", "department", item.name)} />
        </DashboardCard>
        <DashboardCard
          title="Attendance overview"
          headerSlot={<span className="attendance-total">{k.totalEmployees ?? 0} employees</span>}
          loading={resources.attendance?.loading}
          error={resources.attendance?.error}
          retry={load}
          footer={action("View All Attendance", "/dashboard/attendance")}
        >
          <div className="attendance-overview">
            <div className="attendance-progress">
              <div><span>Checked in</span><strong>{k.checkedIn ?? 0}/{k.totalEmployees ?? 0}</strong></div>
              <div className="attendance-progress__track"><span style={{ width: `${k.totalEmployees ? Math.min(100, Math.round((k.checkedIn ?? 0) / k.totalEmployees * 100)) : 0}%` }} /></div>
            </div>
            <div className="attendance-tiles">
              {[
                ["Present", k.statusCounts?.present ?? 0, "success"],
                ["Late", k.statusCounts?.late ?? 0, "warning"],
                ["On leave", k.statusCounts?.onLeave ?? 0, "info"],
                ...(k.statusCounts?.permission ? [["Permission", k.statusCounts.permission, "info"]] : []),
                ["Absent", k.statusCounts?.absent ?? 0, "danger"],
                ["Not marked", k.notMarked ?? 0, "muted"],
              ].map(([label, value, tone]) => (
                <button type="button" key={label} className={`attendance-tile attendance-tile--${tone}`} onClick={() => drill("attendance", "status", label)}>
                  <strong>{value}</strong><span>{label}</span>
                </button>
              ))}
            </div>
            <div className="attendance-checked-out"><AccessTimeOutlined fontSize="small" /><span>Checked out</span><strong>{k.checkedOut ?? 0}</strong></div>
          </div>
        </DashboardCard>
      </section>
      <section className="dashboard-grid dashboard-grid--pair">
        <DashboardCard
          title="Todo"
          loading={resources.projects?.loading}
          footer={action("Manage Tasks", "/dashboard/projects")}
        >
          <div className="todo-summary">
            <div
              className="todo-ring"
              style={{
                "--progress": `${tasks.length ? Math.round((taskEntries[3].value / tasks.length) * 100) : 0}%`,
              }}
            >
              <b>
                {taskEntries[3].value}/{tasks.length}
              </b>
              <span>complete</span>
            </div>
            <div>
              {tasks.slice(0, 3).map((task) => (
                <div className="todo-item" key={task._id || task.title}>
                  <TaskAlt />
                  <span>{task.title}</span>
                </div>
              ))}
              {!tasks.length && (
                <EmptyState
                  title="No data yet"
                  description="New tasks will appear here."
                  minHeight={100}
                />
              )}
            </div>
          </div>
        </DashboardCard>
        <DashboardCard
          title="Employees by department"
          loading={resources.summary?.loading}
          error={resources.summary?.error}
          retry={load}
          footer={action("View All Employees", "/dashboard/employees")}
        >
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={departments} layout="vertical" margin={{ left: 8, right: 36 }}>
              <CartesianGrid stroke="var(--border)" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fill: colors.textMuted, fontSize: 12 }} />
              <YAxis type="category" dataKey="name" width={88} tick={{ fill: colors.textMuted, fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="var(--chart2)" radius={[0, 4, 4, 0]} barSize={18} onClick={(entry) => drill("employees", "department", entry?.name)} style={{ cursor: "pointer" }}>
                {departments.map((item, index) => <Cell key={item.name} fill={chartTeal[index % chartTeal.length]} />)}
                <LabelList dataKey="value" position="right" fill="var(--text-primary)" fontSize={12} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </DashboardCard>
      </section>
      <section className="dashboard-grid dashboard-grid--sales">
        <DashboardCard
          title="Sales overview"
          loading={resources.summary?.loading}
          footer={action("View Reports", "/dashboard/reports")}
        >
          {sales.length ? <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={sales} margin={{ left: -18, right: 8 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" x2="0" y1="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--primary)"
                      stopOpacity={0.25}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--primary)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={colors.border} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: colors.textMuted, fontSize: 12 }}
                />
                <YAxis tick={{ fill: colors.textMuted, fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="var(--chart2)" strokeWidth={3} fill="url(#salesFill)" activeDot={{ r: 6 }} />
              </AreaChart>
          </ResponsiveContainer> : <ChartEmptyPreview kind="line" hint="Sales trends will appear when available." />}
        </DashboardCard>
        <DashboardCard
          title="Invoices by status"
          loading={resources.summary?.loading}
          footer={action("View All Invoices", "/dashboard/reports")}
        >
          <DonutChart
            data={invoiceData}
            total={
              invoiceAmount ? `₹${invoiceAmount.toLocaleString("en-IN")}` : 0
            }
            centerLabel="invoiced"
            emptyText="Invoice data will appear here."
          />
        </DashboardCard>
      </section>
      <section className={`dashboard-grid ${showRecruitmentFunnel || showRecentActivity ? "dashboard-grid--three" : "dashboard-grid--single"}`}>
        {showRecruitmentFunnel && <DashboardCard
          title="Recruitment funnel"
          loading={resources.summary?.loading}
          footer={action("View All Applicants", "/dashboard/onboarding")}
        >
          <RecruitmentVisual data={recruitment} onSelect={(entry) => drill(entry.type, entry.field, entry.filter)} />
        </DashboardCard>}
        {showClockCard && <DashboardCard
          title="Clock-in / out"
          loading={resources.attendance?.loading}
          error={resources.attendance?.error}
          retry={load}
          footer={action("View All Attendance", "/dashboard/attendance")}
        >
          <div className="clock-visual"><div className="clock-visual__total"><ScheduleOutlined /><strong>{k.totalEmployees ?? employees.length}</strong><span>Total Employees</span></div><div className="clock-stats">{[
            {label:"Checked in", count:punches.filter(p => p.checkIn && p.checkIn !== "-").length, field:"checkIn", value:"true"},
            {label:"Checked out", count:punches.filter(p => p.checkOut && p.checkOut !== "-").length, field:"checkOut", value:"true"},
            {label:"Late arrivals", count:attendance.find(item => item.name === "Late")?.value || 0, field:"status", value:"Late"}
          ].map((item,index) => <button key={item.label} type="button" className={`clock-stats__item clock-stats__item--${index}`} onClick={() => item.field === "status" ? drill("attendance", "status", item.value) : navigate("/dashboard/attendance")}><span>{item.label}</span><b>{item.count}</b><em>{percent(item.count,k.totalEmployees || employees.length)}%</em></button>)}</div></div>
        </DashboardCard>}
        {showRecentActivity && <DashboardCard
          title="Recent activities"
          loading={resources.summary?.loading}
          footer={action("View All Activity", "/dashboard/audit-logs")}
        >
          <div className="activity-timeline">
            {feed.recentActivities?.slice(0, 4).map((item, index) => (
              <div className="timeline-item" key={item._id || index}>
                <Avatar src={item.avatar} name={nameOf(item.user)} />
                <div>
                  <strong>
                    {item.title ||
                      item.content ||
                      item.action ||
                      "Workspace activity"}
                  </strong>
                  <small>{dateLabel(item.createdAt)}</small>
                </div>
              </div>
            ))}
            {!feed.recentActivities?.length && (
              <EmptyState
                title="No data yet"
                description="Recent activity will appear here."
                minHeight={180}
              />
            )}
          </div>
        </DashboardCard>}
      </section>
      <section className="dashboard-grid dashboard-grid--half">
        <DashboardCard
          title="Schedules"
          loading={resources.summary?.loading}
          footer={action("View Calendar", "/dashboard/communication")}
        >
          <div className="compact-list">
            {feed.upcomingEvents?.slice(0, 4).map((event, index) => (
              <div className="list-row" key={event._id || index}>
                <ScheduleOutlined />
                <div className="list-copy">
                  <strong>{event.title || event.name}</strong>
                  <small>{dateLabel(event.date || event.startDate)}</small>
                </div>
              </div>
            ))}
            {!feed.upcomingEvents?.length && (
              <EmptyState
                title="No data yet"
                description="Upcoming schedules will appear here."
                minHeight={150}
              />
            )}
          </div>
        </DashboardCard>
      </section>
      <section className="dashboard-grid dashboard-grid--half">
        <DashboardCard
          title="Upcoming birthdays"
          loading={resources.summary?.loading}
          error={resources.summary?.error}
          retry={load}
          footer={action("View Employees", "/dashboard/employees")}
        >
          {feed.upcomingBirthdays?.length ? (
            <div className="people-card-list">
              {feed.upcomingBirthdays.slice(0, 5).map((personData) => (
                <div className="people-card-row" key={personData._id}>
                  <Avatar src={personData.avatar} name={personData.name} sx={{ width: 38, height: 38 }} />
                  <div className="people-card-copy">
                    <strong>{personData.name}</strong>
                    <small>{personData.department}</small>
                  </div>
                  <div className="people-card-meta">
                    <b>{personData.dateLabel}</b>
                    <small>{personData.daysLeft === 0 ? "Today" : `${personData.daysLeft}d left`}</small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No upcoming birthdays" description="No birthdays are scheduled in the next 30 days." minHeight={150} />
          )}
        </DashboardCard>
        <DashboardCard
          title="Top performers"
          loading={resources.performance?.loading}
          error={resources.performance?.error}
          retry={load}
          footer={action("View Performance", "/dashboard/performance")}
        >
          {topPerformers.length ? (
            <div className="people-card-list">
              {topPerformers.map((item, index) => (
                <div className="people-card-row" key={item._id || index}>
                  <Avatar src={item.employee.avatar} name={item.employee.fullName} sx={{ width: 38, height: 38 }} />
                  <div className="people-card-copy">
                    <strong>{item.employee.fullName}</strong>
                    <small>{item.employee.designation || item.employee.role || "Employee"}</small>
                  </div>
                  <div className="people-card-score">
                    <b>{Number(item.score).toFixed(1)}/5</b>
                    <div className="people-card-progress"><span style={{ width: `${Math.min(100, (Number(item.score) / 5) * 100)}%` }} /></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No performance data" description="Reviewed performance data will appear here." minHeight={150} />
          )}
        </DashboardCard>
      </section>
      {/* <button className="dashboard-assistant" type="button" aria-label="Open AI assistant" onClick={() => navigate("/dashboard/communication")}><AutoAwesomeOutlined fontSize="small" /></button> */}
    </div>
  );
}
