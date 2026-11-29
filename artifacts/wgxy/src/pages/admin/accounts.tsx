import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import { formatDate } from "@/lib/china-time";

type AdminUser = Record<string, any>;

export default function AccountsPage() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(
    null,
  );

  const sessionQuery = useQuery({
    queryKey: ["admin-session"],
    queryFn: () => apiGet<{ session: { userId: string; role: string } | null }>(
      "/admin/session",
    ),
  });
  const accountsQuery = useQuery({
    queryKey: ["admin-accounts"],
    queryFn: () => apiGet<{ canManage: boolean; users: AdminUser[] }>("/admin/accounts"),
  });

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiPost("/admin/accounts", payload),
    onSuccess: () => {
      setNotice({ tone: "success", text: "管理员账号已创建。" });
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
    },
    onError: (err) => {
      setNotice({
        tone: "error",
        text: err instanceof ApiError ? err.message : "管理员账号创建失败",
      });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ userId, enabled }: { userId: string; enabled: boolean }) =>
      apiPost(`/admin/accounts/${userId}/enabled`, { enabled }),
    onSuccess: () => {
      setNotice({ tone: "success", text: "管理员账号状态已更新。" });
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
    },
    onError: (err) => {
      setNotice({
        tone: "error",
        text: err instanceof ApiError ? err.message : "状态更新失败",
      });
    },
  });

  const session = sessionQuery.data?.session ?? null;
  const canManage = accountsQuery.data?.canManage ?? false;

  if (accountsQuery.isLoading) {
    return <p className="text-sm text-muted">加载中…</p>;
  }

  if (!canManage) {
    return (
      <section>
        <div className="rounded-lg border border-outline-variant bg-surface p-8 text-center shadow-card">
          <ShieldCheck aria-hidden className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-4 text-lg font-bold text-ink">仅超级管理员可管理账号</h2>
          <p className="mt-3 text-sm text-muted">
            当前账号没有查看和维护管理员账号的权限。
          </p>
        </div>
      </section>
    );
  }

  const users = accountsQuery.data?.users ?? [];

  function onCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const get = (key: string) => {
      const value = formData.get(key);
      return typeof value === "string" ? value.trim() : "";
    };
    createMutation.mutate({
      username: get("username"),
      displayName: get("displayName"),
      password: get("password"),
      role: get("role") || "ADMIN",
      enabled: formData.get("enabled") === "on",
    });
    event.currentTarget.reset();
  }

  return (
    <section>
      {notice ? (
        <div
          className={`mt-6 rounded-lg border px-5 py-4 text-sm ${
            notice.tone === "success"
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-vermilion"
          }`}
        >
          {notice.text}
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 xl:grid-cols-[380px_1fr]">
        <form
          onSubmit={onCreate}
          className="rounded-lg border border-outline-variant bg-surface p-6 shadow-card"
        >
          <div className="flex items-center gap-3 text-primary">
            <ShieldCheck aria-hidden className="h-5 w-5" />
            <h2 className="text-lg font-bold">新建账号</h2>
          </div>
          <div className="mt-5 grid gap-4">
            <TextField label="登录账号" name="username" required />
            <TextField label="显示名称" name="displayName" required />
            <TextField label="初始密码" name="password" type="password" required />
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
              <input type="checkbox" name="enabled" defaultChecked className="h-4 w-4" />
              创建后立即启用
            </label>
          </div>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="mt-6 h-11 w-full rounded-md bg-vermilion px-4 text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark disabled:opacity-60"
          >
            创建管理员
          </button>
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
                  <td className="px-6 py-5 font-medium text-ink">{user.username}</td>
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
                  <td className="px-6 py-5 text-muted">{formatDate(user.createdAt)}</td>
                  <td className="px-6 py-5">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          toggleMutation.mutate({
                            userId: user.id,
                            enabled: !user.enabled,
                          })
                        }
                        disabled={session?.userId === user.id}
                        className="rounded-md border border-outline-variant px-3 py-1.5 text-xs font-medium text-primary hover:bg-vermilion-soft disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {user.enabled ? "禁用" : "启用"}
                      </button>
                    </div>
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
