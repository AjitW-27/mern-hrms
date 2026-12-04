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

const localDate = (value = new Date()) =>
  new Date(value).toLocaleDateString("en-CA");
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
function DashboardCard({ title, children, footer, loading, error, retry }) {
  return (
    <Card className="dashboard-card">
      <div className="dashboard-card__header">
        <span className="dashboard-card__icon" aria-hidden="true"><LayersOutlined fontSize="small" /></span>
        <h2>{title}</h2>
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
  if (!populated.length)
    return (
      <EmptyState title="No data yet" description={emptyText} minHeight={220} />
    );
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
  if (!total) return <EmptyState title="No employee data" description="Department breakdown will appear when records are available." minHeight={220} />;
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
  if (!total) return <EmptyState title="No employee data" description="Employment types will appear when employee records are available." minHeight={200} />;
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
  if (!data.some(item => item.value > 0)) return <EmptyState title="No recruitment data" description="Recruitment stages will appear when records are available." minHeight={220} />;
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
          <div className="dashboard-breadcrumb">Home / Dashboard</div>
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
      <section className="dashboard-grid dashboard-grid--row1">
        <DashboardCard
          title="Employees by department"
          loading={resources.summary?.loading}
          error={resources.summary?.error}
          retry={load}
          footer={action("View All Employees", "/dashboard/employees")}
        >
          <ResponsiveContainer width="100%" height={250}>
            <BarChart
              data={departments}
              layout="vertical"
              margin={{ left: 8, right: 36 }}
            >
              <CartesianGrid stroke="var(--border)" horizontal={false} />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fill: colors.textMuted, fontSize: 12 }}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={88}
                tick={{ fill: colors.textMuted, fontSize: 12 }}
              />
              <Tooltip />
              <Bar
                dataKey="value"
                fill="var(--chart2)"
                radius={[0, 4, 4, 0]}
                barSize={18}
                onClick={(entry) => drill("employees", "department", entry?.name)}
                style={{ cursor: "pointer" }}
              >
                {departments.map((item, index) => <Cell key={item.name} fill={chartTeal[index % chartTeal.length]} />)}
                <LabelList dataKey="value" position="right" fill="var(--text-primary)" fontSize={12} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </DashboardCard>
        <DashboardCard
          title="Headcount"
          loading={resources.summary?.loading}
          footer={action("View All Employees", "/dashboard/employees")}
        >
          <HeadcountChart data={departments} onSelect={(item) => drill("employees", "department", item.name)} />
        </DashboardCard>
        <DashboardCard
          title="Attendance overview"
          loading={resources.attendance?.loading}
          error={resources.attendance?.error}
          retry={load}
          footer={action("View All Attendance", "/dashboard/attendance")}
        >
          <div className="attendance-metrics">{attendance.map((item, index) => <button type="button" key={item.name} className={`attendance-metrics__item attendance-metrics__item--${index}`} onClick={() => drill("attendance", "status", item.name)}><span className="attendance-metrics__icon">{index === 0 ? <CheckCircleOutline /> : index === 1 ? <AccessTimeOutlined /> : index === 2 ? <DescriptionOutlined /> : <HighlightOffOutlined />}</span><strong>{item.value}</strong><span className="attendance-metrics__label">{item.name}</span><small>{percent(item.value, k.totalEmployees || 0)}%</small></button>)}</div>
        </DashboardCard>
      </section>
      <section className="dashboard-grid dashboard-grid--three">
        <DashboardCard
          title="Tasks statistics"
          loading={resources.projects?.loading}
          error={resources.projects?.error}
          retry={load}
          footer={action("Manage Tasks", "/dashboard/projects")}
        >
          <div className="task-summary-visual"><button type="button" className="task-summary-visual__total" onClick={() => navigate("/dashboard/projects")}><AssignmentTurnedInOutlined /><strong>{tasks.length}</strong><span>Total Tasks</span></button><MetricList items={taskEntries} onSelect={(item) => navigate("/dashboard/projects")} /></div>
        </DashboardCard>
        <DashboardCard
          title="Projects by status"
          loading={resources.projects?.loading}
          footer={action("View All Projects", "/dashboard/projects")}
        >
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
            data={projectStatus}
              margin={{ top: 12, right: 6, left: -20 }}
            >
              <CartesianGrid vertical={false} stroke={colors.border} />
              <XAxis
                dataKey="name"
                tick={{ fill: colors.textMuted, fontSize: 11 }}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: colors.textMuted, fontSize: 12 }}
              />
              <Tooltip />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} onClick={(entry) => drill("projects", "status", entry?.status)} style={{ cursor: "pointer" }}>
                {projectStatus.map((item) => (
                  <Cell key={item.name} fill={item.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="priority-chips">
            {priorities.map((item) => (
              <Badge
                key={item.name}
                label={`${item.name} ${item.value}`}
                tone={
                  item.name === "High"
                    ? "danger"
                    : item.name === "Medium"
                      ? "warning"
                      : "success"
                }
              />
            ))}
          </div>
        </DashboardCard>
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
          </ResponsiveContainer> : <EmptyState title="No data yet" description="Sales trends will appear when available." minHeight={220} />}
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
      <section className="dashboard-grid dashboard-grid--three">
        <DashboardCard
          title="Recruitment funnel"
          loading={resources.summary?.loading}
          footer={action("View All Applicants", "/dashboard/onboarding")}
        >
          <RecruitmentVisual data={recruitment} onSelect={(entry) => drill(entry.type, entry.field, entry.filter)} />
        </DashboardCard>
        <DashboardCard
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
        </DashboardCard>
        <DashboardCard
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
        </DashboardCard>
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
        <DashboardCard
          title="Birthdays"
          loading={resources.employees?.loading}
          footer={action("View Employees", "/dashboard/employees")}
        >
          <div className="compact-list">
            {employees
              .filter((person) => person.dateOfBirth)
              .slice(0, 4)
              .map((employee) => (
                <div className="list-row" key={idOf(employee)}>
                  {person(employee)}
                  <Badge label={dateLabel(employee.dateOfBirth)} />
                </div>
              ))}
            {!employees.some((person) => person.dateOfBirth) && (
              <EmptyState
                title="No data yet"
                description="Upcoming birthdays will appear here."
                minHeight={150}
              />
            )}
          </div>
        </DashboardCard>
      </section>
      <section className="dashboard-grid dashboard-grid--half">
        <DashboardCard
          title="Employee status"
          loading={resources.employees?.loading}
          footer={action("View All Employees", "/dashboard/employees")}
        >
          <EmployeeStatusVisual data={status} onSelect={(item) => drill("employees", "employmentType", item.name)} />
        </DashboardCard>
        <DashboardCard
          title="Top performer"
          loading={resources.performance?.loading}
          error={resources.performance?.error}
          retry={load}
          footer={action("View Performance", "/dashboard/performance")}
        >
          {performerEmployee ? (
            <div className="performer">
              {person(performerEmployee)}
              <div>
                <span>Performance score</span>
                <b>{performer.score}/5</b>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No data yet"
              description="Reviewed performance data will appear here."
              minHeight={150}
            />
          )}
        </DashboardCard>
      </section>
    </div>
  );
}
