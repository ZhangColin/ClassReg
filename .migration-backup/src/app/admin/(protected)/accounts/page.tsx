import { ShieldCheck, UserCog } from "lucide-react";
import { listAdminUsers } from "@/server/admin-users";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  createAdminUserAction,
  setAdminUserEnabledAction,
} from "./actions";

type AccountsPageProps = {
  searchParams?: Promise<{ created?: string; updated?: string; error?: string }>;
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export default async function AccountsPage({ searchParams }: AccountsPageProps) {
  const query = (await searchParams) ?? {};
  const session = await getCurrentSession();
  const canManage = session?.role === "SUPER_ADMIN";

  if (!canManage) {
    return (
      <section>
        <div className="flex items-center gap-3">
          <UserCog aria-hidden className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">管理员账号</h1>
            <p className="mt-1 text-sm text-muted">
              管理后台登录账号、角色和启用状态。
            </p>
          </div>
        </div>
        <div className="mt-8 rounded-lg border border-outline-variant bg-surface p-8 text-center shadow-card">
          <ShieldCheck
            aria-hidden
            className="mx-auto h-10 w-10 text-primary"
          />
          <h2 className="mt-4 text-lg font-bold text-ink">
            仅超级管理员可管理账号
          </h2>
          <p className="mt-3 text-sm text-muted">
            当前账号没有查看和维护管理员账号的权限。
          </p>
        </div>
      </section>
    );
  }

  const users = await listAdminUsers(prisma);

  return (
    <section>
      <div className="flex items-center gap-3">
        <UserCog aria-hidden className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">管理员账号</h1>
          <p className="mt-1 text-sm text-muted">
            管理后台登录账号、角色和启用状态。
          </p>
        </div>
      </div>

      {query.created || query.updated ? (
        <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
          {query.created ? "管理员账号已创建。" : "管理员账号状态已更新。"}
        </div>
      ) : null}
      {query.error ? (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-sm text-vermilion">
          {query.error}
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 xl:grid-cols-[380px_1fr]">
        <form
          action={createAdminUserAction}
          className="rounded-lg border border-outline-variant bg-surface p-6 shadow-card"
        >
          <div className="flex items-center gap-3 text-primary">
            <ShieldCheck aria-hidden className="h-5 w-5" />
            <h2 className="text-lg font-bold">新建账号</h2>
          </div>
          <div className="mt-5 grid gap-4">
            <TextField label="登录账号" name="username" required />
            <TextField label="显示名称" name="displayName" required />
            <TextField
              label="初始密码"
              name="password"
              type="password"
              required
            />
            <label className="block text-sm font-medium text-muted">
              角色
              <select
                name="role"
                aria-label="角色"
                defaultValue="ADMIN"
                className="mt-2 h-11 w-full rounded-md border border-outline-variant bg-white px-3 text-sm outline-none focus:border-vermilion"
              >
                <option value="ADMIN">招生管理员</option>
                <option value="SUPER_ADMIN">超级管理员</option>
              </select>
            </label>
            <label className="flex items-center gap-3 rounded-md border border-outline-variant bg-surface-low p-4 text-sm font-medium text-ink">
              <input
                type="checkbox"
                name="enabled"
                defaultChecked
                className="h-4 w-4"
              />
              创建后立即启用
            </label>
          </div>
          <button
            type="submit"
            disabled={!canManage}
            className="mt-6 h-11 w-full rounded-md bg-vermilion px-4 text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            创建管理员
          </button>
          {!canManage ? (
            <p className="mt-3 text-sm text-muted">仅超级管理员可创建账号。</p>
          ) : null}
        </form>

        <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface shadow-card">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-surface-low text-muted">
              <tr>
                <th className="px-6 py-4 font-semibold">账号</th>
                <th className="px-6 py-4 font-semibold">显示名称</th>
                <th className="px-6 py-4 font-semibold">角色</th>
                <th className="px-6 py-4 font-semibold">状态</th>
                <th className="px-6 py-4 font-semibold">创建日期</th>
                <th className="px-6 py-4 text-right font-semibold">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="px-6 py-5 font-medium text-ink">
                    {user.username}
                  </td>
                  <td className="px-6 py-5 text-muted">{user.displayName}</td>
                  <td className="px-6 py-5 text-muted">
                    {user.role === "SUPER_ADMIN" ? "超级管理员" : "招生管理员"}
                  </td>
                  <td className="px-6 py-5">
                    <span
                      className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                        user.enabled
                          ? "bg-vermilion-soft text-primary"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {user.enabled ? "已启用" : "已禁用"}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-muted">
                    {formatDate(user.createdAt)}
                  </td>
                  <td className="px-6 py-5">
                    <form
                      action={setAdminUserEnabledAction.bind(
                        null,
                        user.id,
                        !user.enabled,
                      )}
                      className="flex justify-end"
                    >
                      <button
                        type="submit"
                        disabled={!canManage || session?.userId === user.id}
                        className="rounded-md border border-outline-variant px-3 py-1.5 text-xs font-medium text-primary hover:bg-vermilion-soft disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {user.enabled ? "禁用" : "启用"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function TextField({
  label,
  name,
  type = "text",
  required = false,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium text-muted">
      {label}
      <input
        name={name}
        type={type}
        aria-label={label}
        required={required}
        className="mt-2 h-11 w-full rounded-md border border-outline-variant bg-white px-3 text-sm outline-none focus:border-vermilion"
      />
    </label>
  );
}
