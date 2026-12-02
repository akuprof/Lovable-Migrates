import express, { type Express } from "express";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import healthRouter from "./routes/health";
import postsRouter from "./routes/posts";
import rssRouter from "./routes/rss";

export function mountCustomerPortal(app: Express) {
  const origin = new URL(process.env.PORTAL_ORIGIN ?? "");
  if (origin.protocol !== "https:" || origin.origin !== process.env.PORTAL_ORIGIN || origin.port) {
    throw new Error("PORTAL_ORIGIN must be a canonical HTTPS origin");
  }
  const url = new URL(process.env.VITE_SUPABASE_URL ?? "");
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (url.protocol !== "https:" || !key || !key.startsWith("sb_publishable_")) {
    throw new Error("Customer portals require an HTTPS Supabase URL and a publishable key");
  }

  const publicDir = resolve(process.env.PORTAL_PUBLIC_DIR ?? "public");
  const html = readFileSync(resolve(publicDir, "index.html"), "utf8")
    .replace(/<title>[^<]*<\/title>/, "<title>செய்தித் தளம்</title>")
    .replace(/<meta (?:name|property)="(?:description|author|og:[^"]+|twitter:[^"]+)"[^>]*>/g, "");

  app.use((req, res, next) => {
    if (req.hostname.toLowerCase() !== origin.hostname) {
      res.sendStatus(421);
      return;
    }
    next();
  });

  app.get("/api/portal-runtime", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ supabaseUrl: url.href, supabaseKey: key });
  });
  app.use("/api", healthRouter, postsRouter, rssRouter);
  app.use("/api", (_req, res) => res.sendStatus(404));
  app.get(["/", "/index.html", "/news/:slug", "/admin", "/auth", "/forgot-password", "/reset-password"], (_req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.type("html").send(html);
  });
  app.use(express.static(publicDir, { index: false }));
}
