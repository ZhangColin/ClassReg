import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { apiGet } from "@/lib/api";
export type AdminSession = {
  userId: string;
  role: string;
  user?: {
    id: string;
    username: string;
    displayName: string | null;
    role: string;
  } | null;
};

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-session"],
    queryFn: () => apiGet<{ session: AdminSession | null }>("/admin/session"),
    retry: false,
  });

  const session = data?.session ?? null;

  useEffect(() => {
    if (!isLoading && (isError || !session)) {
      setLocation("/admin/login");
    }
  }, [isLoading, isError, session, setLocation]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted">
        加载中…
      </div>
    );
  }

  if (!session) return null;

  return <>{children}</>;
}
