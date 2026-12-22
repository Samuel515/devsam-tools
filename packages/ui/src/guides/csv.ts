import type { Guide } from "./types";

// Checked against apps/csv/src/lib and components/CsvConverter.tsx.
export const guide: Guide = {
  intro: "CSV Converter changes tables between CSV, JSON and Excel without damaging what's in them. This guide explains how it treats numbers and dates, how to fix a table that looks wrong, and what to expect from nested JSON and large workbooks.",
  sections: [
    {
      heading: "Converting a file",
      steps: [
        "Paste your data, or open a CSV, TSV, JSON or XLSX file. You can also copy cells in Excel or Google Sheets and paste them.",
        "Look at the table. It shows the first 100 rows and up to 40 columns.",
        "Under **Convert to**, choose the format you want.",
        "Press **Download**. For CSV and JSON you can also copy the text."
      ],
      after: [
        "To change only the separator, choose CSV as the result too. That's how you turn a semicolon file into a comma file."
      ]
    },
    {
      heading: "Phone numbers, card numbers and prices",
      paragraphs: [
        "Many converters damage numbers without a warning. Excel does it too when it opens a CSV: 08031234567 loses its zero, and a 16-digit card number ends in 0. Here, a column only becomes numbers if every value in it can be a number without changing. One phone number with a leading zero keeps the whole column as text.",
        "Numbers with more than 15 digits before the decimal point stay as text as well, because spreadsheets can't hold them exactly. Prices keep their decimals, so 12.50 doesn't turn into 12.5. Values such as 1,000 or ₦500 are text, because the comma means different things in different countries.",
        "If you want everything exactly as it was written, untick **Recognise numbers, dates and true or false**."
      ]
    },
    {
      heading: "Dates",
      paragraphs: [
        "Dates written as 2026-12-22 become real dates in Excel, so you can sort and filter them. Dates such as 03/04/2026 are left as text, because they could mean March or April.",
        "When you open an Excel file, dates come out in the year, month, day order whatever they looked like in the sheet. Every program reads that order the same way."
      ]
    },
    {
      heading: "When the table looks wrong",
      list: [
        {
          title: "Everything is in one column",
          body: "The separator was guessed wrong. Choose it under **Columns are separated by**. Files from European versions of Excel often use semicolons."
        },
        {
          title: "The first row of data became the names",
          body: "Untick **First row has the column names**. JSON then holds plain lists, because there are no names to use."
        },
        {
          title: "Rows have different lengths",
          body: "Often a value has a comma in it and no quotation marks around it. The page tells you how many rows are affected and fills the gaps with empty cells."
        },
        {
          title: "A quotation mark is never closed",
          body: "The page gives you the line where it starts. Everything after it ends up in one cell until you fix it in the original file."
        },
        {
          title: "Strange letters in place of accents",
          body: "Older Windows files are recognised by themselves. If a CSV you made here looks wrong in Excel, tick **Show accents correctly in Excel**."
        }
      ]
    },
    {
      heading: "JSON",
      paragraphs: [
        "The best JSON for a table is a list of objects. Each object becomes a row, and each name becomes a column. If some objects have extra names, they get a column too and the other rows stay empty there. A file with one object on each line, often called JSON Lines, works as well.",
        "Objects inside objects are flattened: the city inside an address becomes a column called `address.city`. A list inside a row stays in one cell as JSON. If the file holds several lists, choose the one you want under **List to use**.",
        "Going the other way, columns with the same name get a number, because an object can't use a name twice. If you only want to tidy or check JSON, use the [Dev Formatter](/dev-formatter/)."
      ]
    },
    {
      heading: "Excel files",
      paragraphs: [
        "You can read .xlsx and .xlsm files, one sheet at a time. Formulas give their last saved result. Colours, charts, comments and merged cells aren't kept, because CSV and JSON have nowhere to put them. Files with a password and old .xls files can't be opened. Save a copy as .xlsx without a password first.",
        "The Excel files you download have a bold first row that stays in view when you scroll. Text that begins with an equals sign stays text, so a file from a stranger can't run a formula."
      ]
    },
    {
      heading: "Size and privacy",
      paragraphs: [
        "Files can be up to 95 MB, but a phone may run out of memory sooner. An Excel sheet holds 1,048,576 rows, and the page tells you if your table is longer.",
        "Everything happens on your device, so customer lists and salaries are never uploaded. For a statement from your bank, the [Bank Statement Converter](/bank-statement-converter/) reads the PDF for you."
      ]
    }
  ]
};
