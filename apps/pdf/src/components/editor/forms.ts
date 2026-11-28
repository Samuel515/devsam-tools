// Finds fillable form fields and where their widgets sit on each page.
import { PDFCheckBox, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFTextField } from "pdf-lib";
import type { PDFDocumentProxy } from "@devsam/ui/lib/pdf";
import { load } from "../../lib/ops";
import type { Field, FieldValues } from "./types";

export async function readFields(buf: ArrayBuffer, view: PDFDocumentProxy): Promise<{ fields: Field[]; values: FieldValues }> {
  let doc;
  try {
    doc = await load(buf);
  } catch {
    return { fields: [], values: {} };
  }
  const form = doc.getForm();
  const pages = doc.getPages();
  const fields: Field[] = [];
  const values: FieldValues = {};
  const viewports = new Map<number, Awaited<ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["getViewport"]>>>();

  for (const field of form.getFields()) {
    if (field.isReadOnly()) continue;
    const name = field.getName();
    let kind: Field["kind"];
    let options: string[] | undefined;
    let multiline = false;
    if (field instanceof PDFTextField) {
      kind = "text";
      multiline = field.isMultiline();
      values[name] = field.getText() ?? "";
    } else if (field instanceof PDFCheckBox) {
      kind = "checkbox";
      values[name] = field.isChecked();
    } else if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
      kind = "dropdown";
      options = field.getOptions();
      values[name] = field.getSelected()[0] ?? "";
    } else if (field instanceof PDFRadioGroup) {
      kind = "radio";
      options = field.getOptions();
      values[name] = field.getSelected() ?? "";
    } else {
      continue; // buttons and signature fields
    }

    field.acroField.getWidgets().forEach((w, i) => {
      const ref = doc.context.getObjectRef(w.dict);
      const p = w.P();
      let index = p ? pages.findIndex((pg) => pg.ref === p) : -1;
      if (index < 0 && ref) index = pages.findIndex((pg) => pg.node.Annots()?.asArray().some((a) => a === ref));
      if (index < 0) return;
      const r = w.getRectangle();
      fields.push({
        key: `${name}#${i}`,
        name,
        kind,
        page: index,
        x: r.x,
        y: r.y,
        w: r.width,
        h: r.height,
        multiline,
        options,
        onValue: kind === "radio" ? options?.[i] : undefined,
      });
    });
  }

  // PDF user space to the page's displayed coordinates.
  for (const f of fields) {
    if (!viewports.has(f.page)) viewports.set(f.page, (await view.getPage(f.page + 1)).getViewport({ scale: 1 }));
    const vp = viewports.get(f.page)!;
    const [x1, y1] = vp.convertToViewportPoint(f.x, f.y) as number[];
    const [x2, y2] = vp.convertToViewportPoint(f.x + f.w, f.y + f.h) as number[];
    f.x = Math.min(x1!, x2!);
    f.y = Math.min(y1!, y2!);
    f.w = Math.abs(x2! - x1!);
    f.h = Math.abs(y2! - y1!);
  }
  return { fields, values };
}
