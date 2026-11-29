import { describe, expect, it } from "vitest";
import {
  ENROLLMENT_EXPORT_HEADERS,
  toEnrollmentExportRows,
} from "@/domain/export";

describe("enrollment export rows", () => {
  it("uses the PRD export headers", () => {
    expect(ENROLLMENT_EXPORT_HEADERS).toEqual([
      "班次名称",
      "姓名",
      "性别",
      "单位",
      "职务",
      "民族",
      "手机",
      "报名时间",
      "报名状态",
      "通知状态",
    ]);
  });

  it("maps enrollment data to readable row values", () => {
    const rows = toEnrollmentExportRows([
      {
        className: "岗位能力提升班",
        name: "李四",
        gender: "女",
        organization: "上海市文化馆",
        position: "主任",
        ethnicity: "汉族",
        mobile: "13900139000",
        createdAt: new Date("2026-06-20T01:02:03.000Z"),
        status: "FORMAL",
        notificationStatus: "UNSENT",
      },
    ]);
    expect(rows[0]["报名状态"]).toBe("正式报名");
    expect(rows[0]["通知状态"]).toBe("未通知");
    expect(rows[0]["手机"]).toBe("13900139000");
  });
});
