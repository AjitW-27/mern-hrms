import React from "react";
import ModulePage from "../../components/common/ModulePage";
import { attendanceConfig } from "../../config/moduleConfigs";
import useAuthStore from "../../strore/authStore";

const managementRoles = new Set(["superadmin", "super_admin", "admin", "hr", "manager"]);

const Page = () => {
  const user = useAuthStore((state) => state.user);
  const role = String(user?.role?.code || user?.role?.name || user?.role || "employee").toLowerCase();
  const canManageAttendance = managementRoles.has(role);
  const config = canManageAttendance
    ? attendanceConfig
    : {
        ...attendanceConfig,
        endpoint: "/attendance/my",
        canCreate: false,
        canEdit: false,
        canDelete: false,
        columns: attendanceConfig.columns.filter((column) => column.field !== "employeeName"),
      };

  return <ModulePage config={config} />;
};

export default Page;
