import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend, ApiError } from "@/lib/api";

type SiteSettings = {
  siteName: string;
  siteSubtitle: string;
  logoUrl: string;
  contactPhone: string;
  contactAddress: string;
  footerText: string;
};

const TEXT_FIELDS: { key: keyof SiteSettings; label: string; placeholder: string }[] = [
  { key: "siteName", label: "系统名称", placeholder: "国家文化和旅游干部学院培训系统" },
  { key: "siteSubtitle", label: "副标题（首页大标题）", placeholder: "2026年度自主策划培训班次报名系统" },
  { key: "contactPhone", label: "联系电话", placeholder: "010-8440XXXX" },
  { key: "contactAddress", label: "学院地址", placeholder: "北京市朝阳区惠新北里甲1号" },
  { key: "footerText", label: "页脚版权文字", placeholder: "© 2026 国家文化和旅游干部学院 版权所有" },
];

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [logoReady, setLogoReady] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => apiGet<{ settings: SiteSettings }>("/admin/settings"),
  });

  useEffect(() => {
    if (data && !logoReady) {
      setLogoUrl(data.settings.logoUrl ?? "");
      setLogoReady(true);
    }
  }, [data, logoReady]);

  const mutation = useMutation({
    mutationFn: (payload: SiteSettings) => apiSend("/admin/settings", "PUT", payload),
    onSuccess: () => {
      setNotice({ tone: "success", text: "全站设置已保存，刷新前台页面即可生效。" });
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-settings"] });
    },
    onError: (err) => {
      setNotice({ tone: "error", text: err instanceof ApiError ? err.message : "保存失败" });
    },
  });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setLogoUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const get = (key: string) => {
      const v = formData.get(key);
      return typeof v === "string" ? v.trim() : "";
    };
    mutation.mutate({
      siteName: get("siteName"),
      siteSubtitle: get("siteSubtitle"),
      logoUrl,
      contactPhone: get("contactPhone"),
      contactAddress: get("contactAddress"),
      footerText: get("footerText"),
    });
  }

  const settings = data?.settings;

  return (
    <section>
      {notice ? (
        <div
          className={`mb-6 rounded-lg border px-5 py-4 text-sm ${
            notice.tone === "success"
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-vermilion"
          }`}
        >
          {notice.text}
        </div>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-muted">加载中…</p>
      ) : (
        <form
          onSubmit={onSubmit}
          className="rounded-lg border border-outline-variant bg-surface p-6 shadow-card"
        >
          <div className="grid gap-6 md:grid-cols-2">
            {TEXT_FIELDS.map(({ key, label, placeholder }) => (
              <label
                key={key}
                className={`block text-sm font-medium text-muted ${
                  key === "siteSubtitle" || key === "footerText" ? "md:col-span-2" : ""
                }`}
              >
                {label}
                <input
                  name={key}
                  aria-label={label}
                  defaultValue={settings?.[key] ?? ""}
                  placeholder={placeholder}
                  className="mt-2 h-11 w-full rounded-md border border-outline-variant bg-white px-4 text-sm text-ink outline-none transition focus:border-vermilion"
                />
              </label>
            ))}

            <div className="md:col-span-2">
              <p className="mb-2 text-sm font-medium text-muted">Logo 图片</p>
              <div className="flex flex-wrap items-center gap-4">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Logo 预览"
                    className="h-12 rounded object-contain border border-outline-variant bg-surface-low p-1"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded border border-outline-variant bg-surface-low text-xs text-muted">
                    无
                  </span>
                )}
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 rounded-md border border-outline-variant bg-white px-4 text-sm font-medium text-primary hover:bg-surface-low"
                  >
                    选择图片文件
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  {logoUrl ? (
                    <button
                      type="button"
                      onClick={() => setLogoUrl("")}
                      className="text-xs text-muted hover:text-vermilion text-left"
                    >
                      移除 Logo（恢复默认）
                    </button>
                  ) : null}
                </div>
                <div className="flex-1 min-w-[200px]">
                  <input
                    placeholder="或直接输入图片 URL"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="h-9 w-full rounded-md border border-outline-variant bg-white px-3 text-sm text-ink outline-none transition focus:border-vermilion"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex justify-end">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="h-11 rounded-md bg-vermilion px-6 text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark disabled:opacity-60"
            >
              {mutation.isPending ? "保存中…" : "保存设置"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
