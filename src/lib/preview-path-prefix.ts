import type { LocationRewrite } from "@tanstack/react-router";

/**
 * Path-based preview hosts serve the dev server under `/{port_id}/` and strip
 * that prefix before forwarding, so SSR sees `/` while the browser URL keeps the
 * prefix. TanStack Start resets `basepath` on hydration, so a `rewrite` keeps
 * client routing and generated links aligned with the public URL.
 */
const PATH_BASED_PREVIEW_HOSTS = new Set([
  "preview.grok.genai.mil",
  "preview.grok.mil",
  "preview.grokgsac.com",
]);

const PORT_ID_PREFIX = /^\/hds-[a-z0-9]+-\d+-[a-z0-9]+(?=\/|$)/i;

export function previewPathPrefix(hostname: string, pathname: string): string | undefined {
  if (!PATH_BASED_PREVIEW_HOSTS.has(hostname.toLowerCase())) return undefined;
  return PORT_ID_PREFIX.exec(pathname)?.[0];
}

export function prefixRewrite(prefix: string): LocationRewrite {
  return {
    input: ({ url }) => {
      if (url.pathname === prefix) url.pathname = "/";
      else if (url.pathname.startsWith(`${prefix}/`))
        url.pathname = url.pathname.slice(prefix.length);
      return url;
    },
    output: ({ url }) => {
      url.pathname = `${prefix}${url.pathname}`;
      return url;
    },
  };
}

export function githubPagesPathPrefix(hostname: string, pathname: string): string | undefined {
  // Project Pages live at https://<user>.github.io/<repo>/ . User/org sites
  // (<name>.github.io) are already at /, so there is nothing to strip.
  if (!hostname.toLowerCase().endsWith(".github.io")) return undefined;
  const path = pathname.replace(/\/index\.html$/, "") || "/";
  const segment = path.split("/").filter(Boolean)[0];
  return segment ? `/${segment}` : undefined;
}

export function previewPathRewrite(): LocationRewrite | undefined {
  if (typeof window === "undefined") return undefined;
  const { hostname, pathname } = window.location;
  const prefix =
    previewPathPrefix(hostname, pathname) ?? githubPagesPathPrefix(hostname, pathname);
  return prefix ? prefixRewrite(prefix) : undefined;
}
