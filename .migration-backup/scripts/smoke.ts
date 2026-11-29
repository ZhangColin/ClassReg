const baseUrl = process.env.APP_BASE_URL ?? "http://127.0.0.1:3000";
const paths = ["/", "/admin/login"];

async function checkPath(path: string) {
  const url = new URL(path, baseUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`${url.toString()} returned ${response.status}`);
    }
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  for (const path of paths) {
    await checkPath(path);
  }

  console.log("Smoke checks passed");
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Smoke checks failed: ${message}`);
  process.exit(1);
});
