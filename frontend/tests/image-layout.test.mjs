import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = ts.createSourceFile("Scanner.tsx", readFileSync(new URL("../src/pages/Scanner.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let updateMetrics;
function visit(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(source) === "updateMetrics") {
    updateMetrics = new Function("image", "setImageMetrics", `return (${node.initializer.getText(source)});`);
  }
  ts.forEachChild(node, visit);
}
visit(source);
assert.ok(updateMetrics);

for (const [name, naturalWidth, naturalHeight] of [["landscape", 640, 480], ["portrait", 480, 640], ["square", 640, 640]]) {
  test(`whole ${name} photo fits and detection coordinates stay centered`, () => {
    const image = { naturalWidth, naturalHeight, clientWidth: 970, clientHeight: 871 };
    let metrics;
    updateMetrics(image, value => { metrics = value; })();
    assert.equal(metrics.scaleX, metrics.scaleY);
    assert.ok(metrics.offsetX >= 0 && metrics.offsetY >= 0, "No image edge may lie outside the frame");
    assert.ok(naturalWidth * metrics.scaleX <= image.clientWidth);
    assert.ok(naturalHeight * metrics.scaleY <= image.clientHeight);
    assert.equal(naturalWidth / 2 * metrics.scaleX + metrics.offsetX, image.clientWidth / 2);
    assert.equal(naturalHeight / 2 * metrics.scaleY + metrics.offsetY, image.clientHeight / 2);
  });
}
