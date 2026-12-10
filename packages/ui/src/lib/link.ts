/** Link to a page of the current tool: link("/merge-pdf/") -> "/tools/pdf-toolkit/merge-pdf/". */
export const link = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, "") + path;

/** The same for links inside HTML strings. Links to /tools/ already have the full path. */
export const linkHtml = (html: string) => html.replace(/href="(\/(?!tools\/)[^"]*)"/g, (_, path: string) => `href="${link(path)}"`);
