import { createRoot } from "react-dom/client";
import { StrictMode } from "react";
import App from "./App";
import "./index.css";
import { initAntiScraping } from "./lib/antiScraping";

// Global fetch interceptor to prepend VITE_API_URL to relative requests when deployed
const apiBaseUrl = (import.meta.env.VITE_API_URL as string) || "";
if (apiBaseUrl) {
  const originalFetch = window.fetch;
  window.fetch = async (input, init) => {
    let url = "";
    if (typeof input === "string") {
      url = input;
    } else if (input instanceof URL) {
      url = input.toString();
    } else if (input && typeof input === "object" && "url" in input) {
      url = (input as Request).url;
    }

    const cleanBase = apiBaseUrl.endsWith("/") ? apiBaseUrl.slice(0, -1) : apiBaseUrl;
    const isRelativeApi = url.startsWith("/api/") || url.startsWith("/sitemap.xml") || url.startsWith("/robots.txt");
    const currentOrigin = window.location.origin;
    const isAbsoluteLocalApi = url.startsWith(currentOrigin + "/api/") || 
                               url.startsWith(currentOrigin + "/sitemap.xml") || 
                               url.startsWith(currentOrigin + "/robots.txt");

    if (isRelativeApi || isAbsoluteLocalApi) {
      const path = isRelativeApi ? url : url.substring(currentOrigin.length);
      const newUrl = `${cleanBase}${path}`;

      if (typeof input === "string") {
        input = newUrl;
      } else if (input instanceof URL) {
        input = new URL(newUrl);
      } else if (input && typeof input === "object") {
        const req = input as Request;
        const options: RequestInit = {
          method: req.method,
          headers: new Headers(req.headers),
          mode: req.mode,
          credentials: req.credentials,
          cache: req.cache,
          redirect: req.redirect,
          referrer: req.referrer,
          integrity: req.integrity,
          keepalive: req.keepalive,
          signal: req.signal
        };
        if (req.method !== "GET" && req.method !== "HEAD" && req.body) {
          options.body = req.clone().body;
        }
        input = new Request(newUrl, options);
      }
    }

    return originalFetch(input, init);
  };
}
initAntiScraping();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
