import QRCode from "qrcode";

export async function makeQrCodeDataUrl(url: string) {
  const parsed = new URL(url);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("QR code URL must use http or https");
  }

  return QRCode.toDataURL(parsed.toString(), {
    errorCorrectionLevel: "M",
    margin: 1,
    scale: 8,
    type: "image/png",
  });
}
