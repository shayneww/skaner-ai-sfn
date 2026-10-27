import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";

const source = readFileSync(new URL("../src/components/ScienceIllustration.tsx", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
});
const exports = {};
new Function("require", "exports", outputText)((id) => {
  assert.equal(id, "react/jsx-runtime");
  return jsxRuntime;
}, exports);
const { ScienceIllustration } = exports;

function find(element, predicate) {
  if (!element || typeof element !== "object") return undefined;
  if (predicate(element)) return element;
  for (const child of [element.props?.children].flat()) {
    const match = find(child, predicate);
    if (match) return match;
  }
}

test("the existing network illustration supports touch, click, Enter and Space during the transition", () => {
  let activations = 0, prevented = 0;
  const element = ScienceIllustration({ stage: "activation_grid", onActivate: () => activations++ });
  const control = find(element, (node) => node.props?.role === "button");
  assert.equal(control.props.tabIndex, 0);
  assert.equal(control.props.pointerEvents, "all");
  assert.match(control.props["aria-label"], /Przekaż cechy/);
  assert.equal(find(element, (node) => node.type === "svg").props["aria-hidden"], undefined);
  control.props.onClick();
  for (const key of ["Enter", " ", "ArrowRight"]) {
    control.props.onKeyDown({ key, preventDefault: () => prevented++ });
  }
  assert.equal(activations, 3);
  assert.equal(prevented, 2);
});

test("the usual network illustration stays decorative and the transition reports completion", () => {
  const usual = ScienceIllustration({ stage: "activation_grid" });
  assert.equal(find(usual, (node) => node.props?.role === "button"), undefined);
  assert.equal(find(usual, (node) => node.type === "svg").props["aria-hidden"], true);
  const completed = ScienceIllustration({ stage: "activation_grid", onActivate: () => {}, activated: true });
  assert.equal(find(completed, (node) => node.props?.role === "button").props["aria-disabled"], true);
  assert.match(find(completed, (node) => node.props?.role === "status").props.children, /Cechy przekazane/);
});
