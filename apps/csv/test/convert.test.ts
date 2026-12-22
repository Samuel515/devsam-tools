import assert from "node:assert/strict";
import { test } from "node:test";
import { strToU8, zipSync } from "fflate";
import { parseCsv, readCsv, sniff, writeCsv } from "../src/lib/csv.ts";
import { jsonTable, lists, readJson, writeJson } from "../src/lib/json.ts";
import { isDate, isNumber, names, Num, recognise, show, toTable } from "../src/lib/table.ts";
import { columnName, dateText, kindOf, openXlsx, sheetName, writeXlsx } from "../src/lib/xlsx.ts";

const rows = (s: string, d = ",") => parseCsv(s, d).rows;
const csv = (s: string, header = true) => toTable(readCsv(s).rows, header);

test("quotes, line breaks and empty values", () => {
  assert.deepEqual(rows('a,"b, c","say ""hi"""\r\n1,"two\nlines",\n'), [["a", "b, c", 'say "hi"'], ["1", "two\nlines", ""]]);
  assert.deepEqual(rows("a\n\n\nb"), [["a"], ["b"]]);
  assert.deepEqual(rows('""\nx'), [[""], ["x"]]);
  assert.deepEqual(rows("a,b\r1,2"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(rows(",\n"), [["", ""]]);
  assert.deepEqual(rows('a,b\n1,""'), [["a", "b"], ["1", ""]]);
  assert.deepEqual(rows('5" pipe,x'), [['5" pipe', "x"]]);
  assert.equal(parseCsv('a,b\n1,"oops\n2,3', ",").open, 2);
});

test("finds the separator", () => {
  assert.equal(sniff("a;b;c\n1,5;2,5;3"), ";");
  assert.equal(sniff("a\tb\n1\t2"), "\t");
  assert.equal(sniff('name,note\nAda,"x;y;z"\nObi,"p;q"'), ",");
  assert.equal(sniff("just one column\nmore"), ",");
  assert.deepEqual(readCsv("\ufeffsep=;\r\na;b"), { rows: [["a", "b"]], delimiter: ";", open: 0 });
});

test("random tables survive CSV with every separator", () => {
  let seed = 5;
  const rand = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  const bits = ["a", '"', ",", ";", "\t", "|", "\n", "\r\n", " ", "é", "😀", "0", ""];
  for (let k = 0; k < 300; k++) {
    const w = 1 + rand(4);
    const t = Array.from({ length: 1 + rand(6) }, () => Array.from({ length: w }, () => Array.from({ length: rand(5) }, () => bits[rand(bits.length)]).join("")));
    for (const d of [",", ";", "\t", "|"]) {
      const text = writeCsv(toTable(t, false), d).join("");
      assert.deepEqual(rows(text, d), t);
      assert.deepEqual(rows(text.slice(0, -2), d), t);
    }
  }
});

test("numbers are only recognised when nothing is lost", () => {
  for (const s of ["0", "-5", "12.50", "0.001", "123456789012345", "0.30000000000000004"]) assert.ok(isNumber(s), s);
  for (const s of ["08031234567", "1234567890123456", "1E5", "+5", "1,000", "", " 1", "NaN", ".5", "-"]) assert.ok(!isNumber(s), s);
  const t = recognise(csv("phone,price,ok,mixed\n0803,12.50,TRUE,1\n5,3,false,x\n,,,"));
  assert.deepEqual(t.rows[0]!.map((c) => typeof c), ["string", "object", "boolean", "string"]);
  assert.equal(t.rows[2]![1], null);
});

test("JSON keeps numbers as written and handles awkward names", () => {
  const t = recognise(csv("price,id,id,\n12.50,12345678901234567890,a,b"));
  assert.equal(writeJson(t, false).join(""), '[{"price":12.50,"id":"12345678901234567890","id 2":"a","Column 4":"b"}]\n');
  assert.deepEqual(names(["a", "a", "a 2", ""]), ["a", "a 2", "a 2 2", "Column 4"]);
  assert.deepEqual(JSON.parse(writeJson(csv("a,b\n1,x", false), true).join("")), [["a", "b"], ["1", "x"]]);
  assert.match(writeJson(csv("__proto__\n1"), false).join(""), /"__proto__":"1"/);
});

test("JSON of different shapes becomes a table", () => {
  const read = (s: string, path?: string) => {
    const v = readJson(s);
    return jsonTable(v, path ?? lists(v)[0]!, true);
  };
  const t = read('[{"id":12345678901234567890,"a":{"b":1.0,"c":[1,2]}},{"id":2,"extra":null,"ok":true}]');
  assert.deepEqual(t.head, ["id", "a.b", "a.c", "extra", "ok"]);
  assert.deepEqual(t.rows.map((r) => r.map(show)), [["12345678901234567890", "1.0", "[1,2]", "", ""], ["2", "", "", "", "true"]]);
  assert.deepEqual(read('{"a":1}\n{"a":2}\n').rows.map((r) => show(r[0]!)), ["1", "2"]);
  assert.deepEqual(read("[1,2]").head, ["value"]);
  assert.deepEqual(read('[["x","y"],[1,2]]').head, ["x", "y"]);
  const many = readJson('{"meta":{"n":1},"data":{"small":[{"a":1}],"items":[{"a":1},{"a":2}]}}');
  assert.deepEqual(lists(many), ["data.items", "data.small"]);
  assert.equal(jsonTable(many, "data.small", true).rows.length, 1);
  assert.deepEqual(read('[{"__proto__":{"x":1}}]').head, ["__proto__.x"]);
  assert.throws(() => readJson("{oops"), /isn't valid JSON/);
});

test("Excel files come back unchanged", () => {
  const wide = Array.from({ length: 30 }, (_, i) => `c${i}`);
  const data = csv(`${wide.join(",")}\n0803,12.50,2026-12-22,true,"<b> & ""q""\nline",😀,_x0041_, pad ,=1+1,123456789012345${",".repeat(20)}\n1,3.25,2024-02-29,false,x,,,,,5${",".repeat(20)}`);
  const book = openXlsx(writeXlsx(recognise(data), "My: file", true));
  assert.deepEqual(book.sheets, ["My file"]);
  const back = book.read(0, true);
  assert.deepEqual(back.head, wide);
  assert.deepEqual(back.rows.map((r) => r.slice(0, 10).map(show)), [
    ["0803", "12.5", "2026-12-22", "true", '<b> & "q"\nline', "😀", "_x0041_", " pad ", "=1+1", "123456789012345"],
    ["1", "3.25", "2024-02-29", "false", "x", "", "", "", "", "5"],
  ]);
  assert.ok(back.rows[0]![1] instanceof Num && typeof back.rows[0]![0] === "string");
});

test("cell names, sheet names, formats and dates", () => {
  assert.deepEqual([0, 25, 26, 701, 702, 16383].map(columnName), ["A", "Z", "AA", "ZZ", "AAA", "XFD"]);
  assert.equal(sheetName("a/b:c?"), "a b c");
  assert.equal(sheetName("***"), "Sheet1");
  assert.deepEqual(["General", "0.00", "dd/mm/yyyy", "[h]:mm", '0 "days"', "[Red]0", "h:mm AM/PM", "#,##0.00_);[Red](#,##0.00)", "[$-409]d-mmm"].map(kindOf), ["", "", "date", "length", "", "", "date", "", "date"]);
  assert.deepEqual([dateText(46378, false), dateText(46378.5, false), dateText(0.25, false), dateText(1, false), dateText(61, false), dateText(0.999999999, false)], ["2026-12-22", "2026-12-22 12:00:00", "06:00:00", "1900-01-01", "1900-03-01", "1900-01-01"]);
  assert.ok(isDate("2024-02-29") && !isDate("2026-02-29") && !isDate("22/12/2026"));
});

test("reads files written in other styles, and refuses ones it can't", () => {
  const f = (s: string) => strToU8(s);
  const book = zipSync({
    "_rels/.rels": f('<Relationships><Relationship Id="a" Type="x/officeDocument" Target="/xl/book.xml"/></Relationships>'),
    "xl/book.xml": f('<x:workbook><x:sheets><x:sheet name="A &amp; B" sheetId="1" r:id="s1"/><x:sheet name="Chart" sheetId="2" r:id="s2"/></x:sheets></x:workbook>'),
    "xl/_rels/book.xml.rels": f('<Relationships><Relationship Id="s1" Type="x/worksheet" Target="/xl/s.xml"/><Relationship Id="s2" Type="x/chartsheet" Target="c.xml"/><Relationship Id="t" Type="x/sharedStrings" Target="t.xml"/></Relationships>'),
    "xl/t.xml": f("<x:sst><x:si><x:t>one</x:t></x:si><x:si><x:r><x:t>t</x:t></x:r><x:r><x:t>wo</x:t></x:r><x:rPh sb='0' eb='1'><x:t>ignore</x:t></x:rPh></x:si></x:sst>"),
    "xl/s.xml": f('<x:worksheet><x:cols><x:col min="1"/></x:cols><x:sheetData><x:row r="2"><x:c r="B2" t="s"><x:v>0</x:v></x:c><x:c r="C2"/><x:c r="D2" t="s"><x:v>1</x:v></x:c></x:row><x:row r="3"/><x:row r="4"><x:c r="B4"><x:f>1+1</x:f><x:v>0.30000000000000004</x:v></x:c><x:c r="D4" t="e"><x:v>#N/A</x:v></x:c></x:row></x:sheetData></x:worksheet>'),
  });
  const b = openXlsx(book);
  assert.deepEqual(b.sheets, ["A & B"]);
  assert.deepEqual(b.read(0, false).rows.map((r) => r.map(show)), [["one", "", "two"], ["0.3", "", "#N/A"]]);
  assert.throws(() => openXlsx(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0])), /old \.xls/);
  assert.throws(() => openXlsx(f("hello")), /isn't an Excel/);
  assert.throws(() => writeXlsx(toTable([["x".repeat(40_000)]], false), "a", true), /32,767/);
});
