import { createRoot } from "react-dom/client";
import { loadPortalRuntime } from "@/lib/portal-runtime";
import "./index.css";

const root = createRoot(document.getElementById("root")!);

async function start() {
  await loadPortalRuntime();
  const { default: App } = await import("./App");
  root.render(<App />);
}

void start().catch(() => {
  root.render(<main role="alert" className="container py-12">செய்தித் தளத்தைத் திறக்க முடியவில்லை. மீண்டும் முயற்சி செய்யவும்.</main>);
});
