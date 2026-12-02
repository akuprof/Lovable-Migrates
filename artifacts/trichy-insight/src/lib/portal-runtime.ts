interface PortalRuntime {
  supabaseUrl: string;
  supabaseKey: string;
}

let runtime: PortalRuntime | undefined;

export async function loadPortalRuntime() {
  if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) return;
  const response = await fetch("/api/portal-runtime", { cache: "no-store" });
  if (!response.ok) throw new Error("Portal configuration unavailable");
  const config: PortalRuntime = await response.json();
  if (!config.supabaseUrl || !config.supabaseKey) throw new Error("Incomplete portal configuration");
  runtime = config;
}

export const getPortalRuntime = () => runtime;
export const isCustomerPortal = () => runtime !== undefined;
