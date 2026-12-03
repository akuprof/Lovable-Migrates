import { chmod, mkdir, mkdtemp, readFile, readdir, rename, rm, rmdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const usage = "node deploy/customer-portal/configure.mjs --dir /etc/news-portals/customers --domain news.customer.example --port 8101 --supabase-url https://PROJECT_REF.supabase.co --publishable-key sb_publishable_REPLACE_ME";

async function configure() {
  const { values } = parseArgs({
    options: {
      dir: { type: "string" },
      domain: { type: "string" },
      port: { type: "string" },
      "supabase-url": { type: "string" },
      "publishable-key": { type: "string" },
      help: { type: "boolean" },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  const domain = values.domain?.toLowerCase();
  const port = Number(values.port);
  const supabaseUrl = values["supabase-url"];
  const key = values["publishable-key"];
  if (!values.dir) throw new Error("--dir is required.");
  if (!domain || domain.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
    throw new Error("Use a domain such as news.customer.example, without https:// or a path.");
  }
  if (!/^\d{4,5}$/.test(values.port ?? "") || port < 1024 || port > 65535) {
    throw new Error("Choose a local port between 1024 and 65535.");
  }
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(supabaseUrl ?? "")) {
    throw new Error("Use the customer project's https://PROJECT_REF.supabase.co URL.");
  }
  if (!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key ?? "")) {
    throw new Error("Use a Supabase publishable key.");
  }

  const root = resolve(values.dir);
  const target = join(root, domain);
  await mkdir(root, { recursive: true });
  const lock = join(root, ".configure-lock");
  await mkdir(lock);
  try {
    for (const customer of await readdir(root, { withFileTypes: true })) {
      if (!customer.isDirectory()) continue;
      const config = await readFile(join(root, customer.name, "portal.env"), "utf8").catch((error) => {
        if (error.code !== "ENOENT") throw error;
        return "";
      });
      const settings = config.split("\n");
      if (customer.name === domain) throw new Error("A configuration already exists for this domain.");
      if (settings.includes(`PORTAL_LOCAL_PORT=${port}`)) throw new Error(`Port ${port} is already assigned to ${customer.name}.`);
      if (settings.includes(`VITE_SUPABASE_URL=${supabaseUrl.replace(/\/$/, "")}`)) {
        throw new Error(`This Supabase project is already assigned to ${customer.name}.`);
      }
    }

    const staging = await mkdtemp(join(root, ".portal-"));
    try {
      await writeFile(join(staging, "portal.env"), [
        `PORTAL_ORIGIN=https://${domain}`,
        `PORTAL_LOCAL_PORT=${port}`,
        `VITE_SUPABASE_URL=${supabaseUrl.replace(/\/$/, "")}`,
        `VITE_SUPABASE_PUBLISHABLE_KEY=${key}`,
        "",
      ].join("\n"), { flag: "wx", mode: 0o600 });
      await writeFile(join(staging, "Caddyfile"), `${domain} {\n    reverse_proxy 127.0.0.1:${port}\n}\n`, { flag: "wx" });
      await chmod(staging, 0o755);
      await rename(staging, target);
    } finally {
      await rm(staging, { recursive: true, force: true });
    }
  } finally {
    await rmdir(lock);
  }

  console.log(`Config created in ${target}`);
  console.log(`Admin login: https://${domain}/admin`);
  const envPath = "'" + join(target, "portal.env").replaceAll("'", "'\"'\"'") + "'";
  console.log(`Start: docker compose --env-file ${envPath} -f deploy/customer-portal/compose.yaml -p news-portal-${port} up -d`);
}

configure().catch((error) => {
  console.error(error.message);
  console.error(usage);
  process.exitCode = 1;
});
