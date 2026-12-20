/** Link to a page of the current tool: link("/merge-pdf/") -> "/pdf-toolkit/merge-pdf/". */
export const link = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, "") + path;

/** The same for links inside HTML strings. Links to other tools are absolute, so they're left alone. */
export const linkHtml = (html: string) => html.replace(/href="(\/[^"]*)"/g, (_, path: string) => `href="${link(path)}"`);
