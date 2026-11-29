import type { TrainingClass } from "@prisma/client";
import {
  CLASS_CATEGORIES,
  CLASS_STATUS,
  CLASS_STATUS_LABEL,
} from "@/domain/constants";
import { formatChinaDateTimeInput } from "@/lib/china-time";

type ClassFormProps = {
  action: (formData: FormData) => Promise<void>;
  trainingClass?: TrainingClass;
};

const statusOptions = Object.values(CLASS_STATUS);
const fieldClass =
  "mt-2 w-full rounded-md border border-outline-variant bg-white px-3 py-2.5 text-sm outline-none transition focus:border-vermilion";
const labelClass = "block text-sm font-medium text-muted";

export function ClassForm({ action, trainingClass }: ClassFormProps) {
  return (
    <form
      action={action}
      className="mt-6 grid gap-6 rounded-lg border border-outline-variant bg-surface p-6 shadow-card"
    >
      <section className="grid gap-5">
        <h2 className="text-lg font-bold text-ink">基础信息</h2>
        <label className={labelClass}>
          班次名称
          <input
            name="name"
            aria-label="班次名称"
            defaultValue={trainingClass?.name}
            required
            className={fieldClass}
          />
        </label>

        <div className="grid gap-5 md:grid-cols-2">
          <label className={labelClass}>
            培训类型
            <select
              name="category"
              aria-label="培训类型"
              defaultValue={trainingClass?.category ?? CLASS_CATEGORIES[0]}
              className={fieldClass}
            >
              {CLASS_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            班次状态
            <select
              name="status"
              aria-label="班次状态"
              defaultValue={trainingClass?.status ?? CLASS_STATUS.DRAFT}
              className={fieldClass}
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {CLASS_STATUS_LABEL[status]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className={labelClass}>
          培训主题
          <input
            name="theme"
            aria-label="培训主题"
            defaultValue={trainingClass?.theme}
            required
            className={fieldClass}
          />
        </label>

        <label className={labelClass}>
          培训对象
          <textarea
            name="targetAudience"
            aria-label="培训对象"
            defaultValue={trainingClass?.targetAudience}
            required
            rows={3}
            className={fieldClass}
          />
        </label>

        <label className={labelClass}>
          班次简介
          <textarea
            name="description"
            aria-label="班次简介"
            defaultValue={trainingClass?.description}
            required
            rows={4}
            className={fieldClass}
          />
        </label>

        <label className={labelClass}>
          课程方向
          <textarea
            name="courseDirection"
            aria-label="课程方向"
            defaultValue={trainingClass?.courseDirection}
            required
            rows={3}
            className={fieldClass}
          />
        </label>
      </section>

      <section className="grid gap-5 border-t border-outline-variant pt-6">
        <h2 className="text-lg font-bold text-ink">报名规则</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <TextField
            label="报名开始时间"
            name="enrollmentStartTime"
            defaultValue={formatChinaDateTimeInput(
              trainingClass?.enrollmentStartTime,
            )}
            placeholder="2026-07-01 09:00"
          />
          <TextField
            label="报名结束时间"
            name="enrollmentEndTime"
            defaultValue={formatChinaDateTimeInput(
              trainingClass?.enrollmentEndTime,
            )}
            placeholder="2026-07-10 18:00"
          />
          <NumberField
            label="成班人数"
            name="minOpenCount"
            defaultValue={trainingClass?.minOpenCount ?? 40}
          />
          <NumberField
            label="正式名额"
            name="maxFormalCount"
            defaultValue={trainingClass?.maxFormalCount ?? 40}
          />
        </div>

        <label className="flex items-start gap-3 rounded-md border border-outline-variant bg-surface-low p-4 text-sm font-medium text-ink">
          <input
            type="checkbox"
            name="waitlistEnabled"
            defaultChecked={trainingClass?.waitlistEnabled ?? true}
            className="mt-1 h-4 w-4"
          />
          <span>正式名额满后允许进入候补名单</span>
        </label>
      </section>

      <section className="grid gap-5 border-t border-outline-variant pt-6">
        <h2 className="text-lg font-bold text-ink">开班与报到</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <TextField
            label="计划开班时间"
            name="plannedStartTime"
            defaultValue={formatChinaDateTimeInput(
              trainingClass?.plannedStartTime,
            )}
            placeholder="2026-08-01 09:00"
          />
          <TextField
            label="报到时间"
            name="checkinTime"
            defaultValue={formatChinaDateTimeInput(trainingClass?.checkinTime)}
            placeholder="2026-07-31 14:00"
          />
          <TextField
            label="培训地点"
            name="location"
            defaultValue={trainingClass?.location ?? ""}
            placeholder="北京东院区"
          />
          <NumberField
            label="培训天数"
            name="durationDays"
            defaultValue={trainingClass?.durationDays ?? ""}
          />
          <TextField
            label="费用说明"
            name="fee"
            defaultValue={trainingClass?.fee ?? ""}
            placeholder="免费"
          />
          <TextField
            label="附件地址"
            name="attachmentUrl"
            defaultValue={trainingClass?.attachmentUrl ?? ""}
            placeholder="https://example.com/file.pdf"
          />
        </div>

        <label className={labelClass}>
          报到须知
          <textarea
            name="checkinNotice"
            aria-label="报到须知"
            defaultValue={trainingClass?.checkinNotice ?? ""}
            rows={4}
            className={fieldClass}
          />
        </label>
      </section>

      <section className="grid gap-5 border-t border-outline-variant pt-6">
        <h2 className="text-lg font-bold text-ink">联系人</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <label className={labelClass}>
            联系人
            <input
              name="contactName"
              aria-label="联系人"
              defaultValue={trainingClass?.contactName}
              required
              className={fieldClass}
            />
          </label>

          <label className={labelClass}>
            联系电话
            <input
              name="contactPhone"
              aria-label="联系电话"
              defaultValue={trainingClass?.contactPhone}
              required
              className={fieldClass}
            />
          </label>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          className="rounded-md bg-vermilion px-5 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark"
        >
          保存班次
        </button>
      </div>
    </form>
  );
}

function TextField({
  label,
  name,
  defaultValue,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue: string;
  placeholder: string;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input
        name={name}
        aria-label={label}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className={fieldClass}
      />
    </label>
  );
}

function NumberField({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue: number | string;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input
        type="number"
        min={1}
        name={name}
        aria-label={label}
        defaultValue={defaultValue}
        className={fieldClass}
      />
    </label>
  );
}
