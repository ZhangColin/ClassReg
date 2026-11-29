"use client";

import { useEffect, useState } from "react";
import { buildNotificationContent } from "@/domain/notification";

type NotificationPreviewProps = {
  formId: string;
  trainingClassName: string;
  detailUrl: string;
  defaults: {
    startTime: string;
    checkinTime: string;
    location: string;
    contactName: string;
    contactPhone: string;
    note: string;
  };
};

export function NotificationPreview({
  formId,
  trainingClassName,
  detailUrl,
  defaults,
}: NotificationPreviewProps) {
  const [fields, setFields] = useState(defaults);

  useEffect(() => {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    if (!form) return;

    const readForm = () => {
      const formData = new FormData(form);
      setFields({
        startTime: stringValue(formData, "startTime", defaults.startTime),
        checkinTime: stringValue(formData, "checkinTime", defaults.checkinTime),
        location: stringValue(formData, "location", defaults.location),
        contactName: stringValue(formData, "contactName", defaults.contactName),
        contactPhone: stringValue(
          formData,
          "contactPhone",
          defaults.contactPhone,
        ),
        note: stringValue(formData, "note", defaults.note),
      });
    };

    readForm();
    form.addEventListener("input", readForm);
    form.addEventListener("change", readForm);
    return () => {
      form.removeEventListener("input", readForm);
      form.removeEventListener("change", readForm);
    };
  }, [defaults, formId]);

  const content = buildNotificationContent({
    className: trainingClassName,
    detailUrl,
    ...fields,
  });

  return (
    <div className="rounded-lg border border-outline-variant bg-surface-low p-5">
      <h2 className="text-lg font-bold text-ink">短信预览</h2>
      <p className="mt-4 whitespace-pre-wrap break-words rounded-md bg-white p-4 text-sm leading-7 text-muted">
        {content}
      </p>
    </div>
  );
}

function stringValue(formData: FormData, key: string, fallback: string) {
  const value = formData.get(key);
  if (typeof value !== "string") return fallback;
  return value.trim() || fallback;
}
