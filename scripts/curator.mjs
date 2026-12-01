const defaultBase = "https://papers-a-day.subdomain.wtf";

async function main() {
  const args = process.argv.slice(2);
  const baseIndex = args.indexOf("--base");
  const base = baseIndex === -1 ? defaultBase : args.splice(baseIndex, 2)[1];
  const [command, first, second] = args;
  const token = process.env.CURATOR_TOKEN;
  if (!token) throw new Error("Set CURATOR_TOKEN to use the curator API.");
  if (!base) throw new Error("Provide a URL after --base.");
  const url = new URL("/api/curator", base);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Use an HTTP or HTTPS base URL.");

  let payload;
  if (command === "list" && args.length <= 2) {
    payload = { action: "list", slug: first };
  } else if (command === "set-status" && args.length === 3) {
    payload = { action: "setStatus", id: first, status: second };
  } else if (command === "delete-suggestion" && args.length === 2) {
    payload = { action: "deleteSuggestion", id: first };
  } else if (command === "delete-comment" && args.length === 3) {
    payload = { action: "deleteComment", slug: first, id: second };
  } else {
    throw new Error("Usage: node scripts/curator.mjs [--base URL] list [slug] | set-status <id> <status> | delete-suggestion <id> | delete-comment <slug> <id>");
  }

  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "error",
  });
  const result = await response.json();
  if (!response.ok) throw new Error(`HTTP ${response.status} ${result.error ?? ""}`);
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
