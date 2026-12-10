// Runs only for requests outside /tools/, which means the tool's old subdomain. Sends them to the new address.
import { origin, toolBase, tools } from "./tools";

export default {
  fetch(request: Request): Response {
    const url = new URL(request.url);
    const name = url.hostname.split(".")[0]!.replace(/^devsam-/, "");
    const tool = tools.find((t) => t.slug === name);
    if (!tool) return new Response("Not found", { status: 404 });
    const path = /^\/(ads|robots)\.txt$/.test(url.pathname)
      ? url.pathname
      : /^\/privacy\/?$/.test(url.pathname)
        ? "/tools/privacy/"
        : toolBase(tool.slug) + url.pathname;
    return Response.redirect(origin + path + url.search, 301);
  },
};
