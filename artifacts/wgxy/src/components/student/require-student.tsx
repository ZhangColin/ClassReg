import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { apiGet } from "@/lib/api";

export type StudentSession = {
  studentId: string;
  mobile: string;
  name: string | null;
};

export function useStudentSession() {
  return useQuery({
    queryKey: ["student-session"],
    queryFn: () => apiGet<{ session: StudentSession | null }>("/student/session"),
    retry: false,
  });
}

export function RequireStudent({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const { data, isLoading, isError } = useStudentSession();
  const session = data?.session ?? null;

  useEffect(() => {
    if (!isLoading && (isError || !session)) {
      setLocation("/login");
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
