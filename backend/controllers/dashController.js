// controllers/dashController.js
const Employee = require("../models/employeeModel");
const Department = require("../models/departmentModel");
const Project = require("../models/projectModel");
const Attendance = require("../models/attendanceModel");
const Leave = require("../models/leaveModule");
const { Announcement, Holiday } = require("../models/otherModel");
const AuditLog = require("../models/auditLogModel");
const { Meeting } = require("../models/communicationModel");

// Try to require Payroll (two models exist in project)
let Payroll;
try {
    Payroll = require("../models/payrollModel");
} catch {
    Payroll = require("../models/payrollModels.example");
}

// ═══════════════════════════════════════════════════════════════
// GET DASHBOARD SUMMARY — role-aware, fully dynamic
// ═══════════════════════════════════════════════════════════════
exports.getDashboardSummary = async (req, res) => {
    try {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).formatToParts(new Date());
        const part = (type) => parts.find((item) => item.type === type)?.value || "";
        const today = `${part("year")}-${part("month")}-${part("day")}`;
        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();
        const userRole = String(req.userRole || req.user?.role || "employee").toLowerCase();
        const canViewPayroll = ["superadmin", "super_admin", "admin", "hr"].includes(userRole);

        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

        // ── Run all queries in parallel ──────────────────────────────────────
        const [
            totalEmployees,
            totalDepartments,
            activeProjects,
            payrollAgg,
            todayPresent,
            todayAbsent,
            todayLate,
            pendingLeaves,
            departmentDist,
            recentAuditLogs,
            announcements,
            upcomingHolidays,
            monthlyAttendanceTrend,
            leaveTypeDist,
            monthlyPayrollTrend,
            newJoineesThisMonth,
            genderDist,
            employmentTypeDist,
            projectStatusDist,
            upcomingMeetings,
            todayAttendance,
        ] = await Promise.all([
            Employee.countDocuments({ isActive: true, tenantId: String(req.tenantId) }),
            Department.countDocuments({ isActive: true, organization: req.tenantId }),
            Project.countDocuments({ status: "In Progress", organization: req.tenantId }),

            canViewPayroll ? Payroll.aggregate([{ $group: { _id: null, total: { $sum: "$netSalary" } } }]).catch(() => []) : Promise.resolve([]),

            Attendance.countDocuments({ date: today, status: "Present", tenantId: String(req.tenantId) }),
            Attendance.countDocuments({ date: today, status: "Absent", tenantId: String(req.tenantId) }),
            Attendance.countDocuments({ date: today, status: "Late", tenantId: String(req.tenantId) }),

            Leave.countDocuments({ status: "pending" }),

            Employee.aggregate([
                { $match: { isActive: true, tenantId: String(req.tenantId) } },
                { $group: { _id: "$department", count: { $sum: 1 } } },
                { $sort: { count: -1 } }
            ]),

            AuditLog.find({ "metadata.status": { $ne: "failed" } })
                .sort({ createdAt: -1 })
                .limit(8)
                .populate("actor", "name")
                .select("actor action entityType createdAt metadata"),

            Announcement.find({ organization: req.tenantId, isActive: true, $and: [
                { $or: [{ publishDate: { $exists: false } }, { publishDate: { $lte: now } }] },
                { $or: [{ expiryDate: null }, { expiryDate: { $exists: false } }, { expiryDate: { $gte: now } }] }
            ] })
                .sort({ publishDate: -1, createdAt: -1 })
                .limit(5)
                .populate("postedBy", "name")
                .catch(() => []),

            Holiday.find({
                organization: req.tenantId,
                date: { $gte: now, $lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) },
                isActive: true
            }).sort({ date: 1 }).limit(5).catch(() => []),

            // Last 7 days attendance trend
            Attendance.aggregate([
                {
                    $match: {
                        date: {
                            $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
                        }
                    }
                },
                { $group: { _id: { date: "$date", status: "$status" }, count: { $sum: 1 } } },
                { $sort: { "_id.date": 1 } }
            ]).catch(() => []),

            Leave.aggregate([
                { $group: { _id: "$leaveType", count: { $sum: 1 } } }
            ]).catch(() => []),

            // Last 6 months payroll
            canViewPayroll ? Payroll.aggregate([
                { $group: { _id: { month: "$month", year: "$year" }, total: { $sum: "$netSalary" }, count: { $sum: 1 } } },
                { $sort: { "_id.year": -1, "_id.month": -1 } },
                { $limit: 6 }
            ]).catch(() => []) : Promise.resolve([]),

            Employee.countDocuments({
                tenantId: String(req.tenantId),
                joiningDate: {
                    $gte: new Date(currentYear, currentMonth - 1, 1),
                    $lt: new Date(currentYear, currentMonth, 1)
                }
            }),

            Employee.aggregate([
                { $match: { isActive: true, gender: { $exists: true } } },
                { $group: { _id: "$gender", count: { $sum: 1 } } }
            ]),

            Employee.aggregate([
                { $match: { isActive: true, tenantId: String(req.tenantId) } },
                { $group: { _id: "$employmentType", count: { $sum: 1 } } }
            ]),

            Project.aggregate([
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ]),

            Meeting.find({
                status: "scheduled",
                startAt: { $gte: now, $lte: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000) },
                $or: [{ organizer: req.user._id }, { participants: req.user._id }]
            }).sort({ startAt: 1 }).limit(6).lean().catch(() => []),
            Attendance.find({ date: today, tenantId: String(req.tenantId) })
                .select("status checkIn checkOut")
                .lean()
                .catch(() => []),
        ]);

        // ── Process attendance trend ─────────────────────────────────────────
        const attMap = {};
        monthlyAttendanceTrend.forEach(item => {
            const d = item._id.date;
            if (!attMap[d]) attMap[d] = { date: d, Present: 0, Absent: 0, Late: 0 };
            const s = item._id.status;
            if (["Present"].includes(s)) attMap[d].Present += item.count;
            if (s === "Absent") attMap[d].Absent += item.count;
            if (s === "Late") { attMap[d].Late += item.count; attMap[d].Present += item.count; }
        });
        const attendanceTrend = Object.values(attMap).map(d => ({
            ...d,
            date: new Date(d.date).toLocaleDateString("en-IN", { month: "short", day: "numeric" })
        }));

        // ── Process payroll trend ────────────────────────────────────────────
        const payrollTrend = monthlyPayrollTrend.reverse().map(item => ({
            month: monthNames[(item._id.month || 1) - 1],
            total: Math.round(item.total || 0),
            count: item.count
        }));

        // ── Recent activities ────────────────────────────────────────────────
        const recentActivities = recentAuditLogs.map((entry) => {
            const source = `${entry.entityType || ""} ${entry.action || ""}`.toLowerCase();
            const type = source.includes("leave")
                ? "leave"
                : source.includes("payroll")
                    ? "payroll"
                    : source.includes("project")
                        ? "project"
                        : source.includes("announcement")
                            ? "announcement"
                            : source.includes("attendance")
                                ? "attendance"
                                : "employee";

            return {
                type,
                content: entry.action || "System activity recorded",
                subContent: entry.actor?.name ? `by ${entry.actor.name}` : "System",
                time: entry.createdAt,
                icon: "activity"
            };
        }).slice(0, 6);

        const activeDepartments = await Department.find({ isActive: true, organization: req.tenantId }).select("name").lean();
        const departmentCounts = new Map(departmentDist.map((item) => [item._id || "Unassigned", item.count]));
        const departmentDistribution = activeDepartments.map((department) => ({ name: department.name, value: departmentCounts.get(department.name) || 0 }));
        departmentCounts.forEach((value, name) => { if (!departmentDistribution.some(item => item.name === name)) departmentDistribution.push({ name, value }); });

        const attendanceRate = totalEmployees > 0
            ? Math.round((todayPresent / totalEmployees) * 100) : 0;
        const statusCounts = {
            present: todayAttendance.filter((row) => String(row.status).toLowerCase() === "present").length,
            late: todayAttendance.filter((row) => String(row.status).toLowerCase() === "late").length,
            onLeave: todayAttendance.filter((row) => ["on leave", "leave"].includes(String(row.status).toLowerCase())).length,
            permission: todayAttendance.filter((row) => String(row.status).toLowerCase() === "permission").length,
            absent: todayAttendance.filter((row) => String(row.status).toLowerCase() === "absent").length,
        };
        const classified = Object.values(statusCounts).reduce((sum, value) => sum + value, 0);
        const notMarked = Math.max(0, totalEmployees - classified);
        const checkedIn = todayAttendance.filter((row) => row.checkIn && row.checkIn !== "-").length;
        const checkedOut = todayAttendance.filter((row) => row.checkOut && row.checkOut !== "-").length;

        const birthdayEmployees = await Employee.find({
            tenantId: String(req.tenantId),
            isActive: true,
            dateOfBirth: { $exists: true, $ne: null },
        }).select("fullName department designation avatar dateOfBirth").lean();

        const kolkataParts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).formatToParts(new Date());
        const kolkataPart = (type) => Number(kolkataParts.find((item) => item.type === type)?.value || 0);
        const todayInKolkata = new Date(kolkataPart("year"), kolkataPart("month") - 1, kolkataPart("day"));

        const birthdayDateLabel = (date) => date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
        });

        const upcomingBirthdays = birthdayEmployees.map((employee) => {
            const dobParts = new Intl.DateTimeFormat("en-CA", {
                timeZone: "Asia/Kolkata",
                month: "2-digit",
                day: "2-digit",
            }).formatToParts(new Date(employee.dateOfBirth));
            const month = Number(dobParts.find((item) => item.type === "month")?.value || 0);
            const day = Number(dobParts.find((item) => item.type === "day")?.value || 0);
            let year = todayInKolkata.getFullYear();
            if (month === 2 && day === 29) {
                const leap = new Date(year, 1, 29).getMonth() === 1;
                const monthDay = leap ? 29 : 28;
                const occurrence = new Date(year, 1, monthDay);
                if (occurrence < todayInKolkata) {
                    year += 1;
                    const nextLeap = new Date(year, 1, 29).getMonth() === 1;
                    return {
                        employee,
                        occurrence: new Date(year, 1, nextLeap ? 29 : 28),
                        daysLeft: 0,
                    };
                }
                return { employee, occurrence, daysLeft: 0 };
            }
            let occurrence = new Date(year, month - 1, day);
            if (occurrence < todayInKolkata) occurrence = new Date(year + 1, month - 1, day);
            return { employee, occurrence, daysLeft: 0 };
        }).map((item) => {
            const start = new Date(todayInKolkata.getFullYear(), todayInKolkata.getMonth(), todayInKolkata.getDate());
            const daysLeft = Math.round((item.occurrence - start) / 86400000);
            return { employee: item.employee, occurrence: item.occurrence, daysLeft };
        }).filter(({ daysLeft }) => daysLeft >= 0 && daysLeft <= 30)
            .sort((a, b) => a.daysLeft - b.daysLeft || a.employee.fullName.localeCompare(b.employee.fullName))
            .slice(0, 5)
            .map(({ employee, occurrence, daysLeft }) => ({
                _id: employee._id,
                name: employee.fullName,
                department: employee.department || "Unassigned",
                avatar: employee.avatar || null,
                dateLabel: birthdayDateLabel(occurrence),
                daysLeft,
            }));

        const response = {
            success: true,
            kpis: {
                totalEmployees,
                totalDepartments,
                activeProjects,
                totalPayroll: payrollAgg[0]?.total || 0,
                todayPresent,
                todayAbsent,
                todayLate,
                statusCounts,
                notMarked,
                checkedIn,
                checkedOut,
                pendingLeaves,
                totalLeaveRequests: canViewPayroll ? await Leave.countDocuments() : undefined,
                attendanceRate,
                newJoineesThisMonth,
            },
            charts: {
                departmentDistribution,
                attendanceTrend,
                leaveTypeDistribution: leaveTypeDist.map(l => ({
                    name: (l._id || "other").charAt(0).toUpperCase() + (l._id || "other").slice(1),
                    value: l.count
                })),
                payrollTrend,
                genderDistribution: genderDist.map(g => ({
                    name: g._id || "Not Specified",
                    value: g.count
                })),
                employmentTypeDistribution: employmentTypeDist.map(e => ({
                    name: e._id || "Unknown",
                    value: e.count
                })),
                projectStatusDistribution: projectStatusDist.map(p => ({
                    name: p._id || "Unknown",
                    value: p.count
                }))
            },
            feed: {
                recentActivities,
                upcomingBirthdays,
                announcements: announcements.map(a => ({
                    _id: a._id,
                    title: a.title,
                    message: a.message,
                    audience: a.audience,
                    postedBy: a.postedBy?.name || "HR Team",
                    createdAt: a.createdAt
                })),
                upcomingHolidays: upcomingHolidays.map(h => ({
                    _id: h._id,
                    name: h.name,
                    date: h.date,
                    type: h.type
                })),
                upcomingEvents: upcomingMeetings.map(m => ({
                    _id: m._id,
                    title: m.title,
                    startAt: m.startAt,
                    endAt: m.endAt,
                    meetingType: m.meetingType,
                    location: m.location
                }))
            }
        };

        // Role-based data filtering
        if (!canViewPayroll) {
            delete response.kpis.totalPayroll;
            delete response.kpis.pendingLeaves;
            delete response.kpis.todayAbsent;
            delete response.charts.payrollTrend;
        }

        res.status(200).json(response);

    } catch (error) {
        console.error("Dashboard API Error:", error);
        res.status(500).json({ success: false, message: "Dashboard data could not be retrieved." });
    }
};
