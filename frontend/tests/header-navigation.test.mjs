import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Link, MemoryRouter } from "react-router-dom";
import ts from "typescript";
import { getScreenMode } from "../src/utils/scanner.ts";

const scanner = ts.createSourceFile("Scanner.tsx", readFileSync(new URL("../src/pages/Scanner.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let header;
function visit(node) {
  if (ts.isJsxElement(node) && node.openingElement.tagName.getText(scanner) === "header") header = node;
  ts.forEachChild(node, visit);
}
visit(scanner);
assert.ok(header);
const { outputText } = ts.transpileModule(`const Header = () => (${header.getText(scanner)});`, { compilerOptions: { target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.React } });
const types = ts.createSourceFile("scanner.ts", readFileSync(new URL("../src/types/scanner.ts", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true);
const stageType = types.statements.find(node => ts.isTypeAliasDeclaration(node) && node.name.text === "ScanStage");
const stages = stageType.type.types.map(node => node.literal.text);
const views = [
  { name: "start", hasStarted: false, processStage: "idle" },
  ...stages.map(processStage => ({ name: processStage, hasStarted: true, processStage })),
  ...["intro", "map"].map(scanView => ({ name: `scanning-${scanView}`, hasStarted: true, processStage: "scanning", scanView })),
  ...["prediction", "heatmap_quiz"].flatMap(processStage => [null, processStage].map(educationViewForStage => ({ name: `${processStage}-${educationViewForStage ? "question" : "intro"}`, hasStarted: true, processStage, educationViewForStage }))),
  ...["details", "save"].map(cardView => ({ name: `card-${cardView}`, hasStarted: true, processStage: "card_result", cardView })),
];

for (const view of views) {
  test(`shared header links directly to ranking in ${view.name}`, () => {
    const context = { React, Link, AuthorsNotice: () => null, usLogo: "logo.svg", ...view, screenMode: getScreenMode(view.hasStarted, view.processStage), showCardResult: view.processStage === "card_result", handleCardRankingNavigation: () => assert.fail("Header navigation must not save a card") };
    const Header = new Function(...Object.keys(context), `${outputText}; return Header;`)(...Object.values(context));
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Header)));
    assert.match(html, /<a\b[^>]*href="\/leaderboard"[^>]*>🏆 Ranking Odkrywców<\/a>/);
    assert.equal((html.match(/header-nav-pill/g) || []).length, 1);
  });
}

test("header link has no mission reset, XP, stage or save click handler", () => {
  const links = [];
  function collect(node) {
    if (ts.isJsxOpeningElement(node) && node.tagName.getText(scanner) === "Link") links.push(node);
    ts.forEachChild(node, collect);
  }
  collect(header);
  assert.equal(links.length, 1);
  assert.deepEqual(links[0].attributes.properties.map(node => node.name.text).sort(), ["className", "to"]);
});
