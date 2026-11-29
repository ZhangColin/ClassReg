import { describe, expect, it } from "vitest";
import { makeQrCodeDataUrl } from "@/lib/qrcode";

describe("makeQrCodeDataUrl", () => {
  it("generates a PNG data URL for a public URL", async () => {
    const dataUrl = await makeQrCodeDataUrl(
      "https://training.example.com/classes/class-1/register?source=qr",
    );

    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
    expect(dataUrl.length).toBeGreaterThan(100);
  });
});
