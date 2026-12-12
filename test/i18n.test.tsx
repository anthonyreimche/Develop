// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// Develop in the interface's language (Safelight 3.2.11, #326). Its text is
// keyed by the English: the view reads it through api.i18n, and what it
// registers (the module's label) Safelight translates under the same key.
// Every locale file translates every key the extension shows.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate } from "../src/index";
import { DevelopStatusBar, DevelopView } from "../src/DevelopView";
import { setZoom } from "../src/zoom";
import manifest from "../safelight.json";
import { fakeApi, photo } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(() => {
  cleanup();
  setZoom(null);
});

/** Every key Develop shows: what it registers, and what its view and status
 *  bar ask for with and without a photo open. */
function shownKeys(): Set<string> {
  const keys = new Set<string>();
  const rig = fakeApi();
  activate(rig.api);
  for (const m of rig.modules) keys.add(m.label);
  keys.add(manifest.name);
  for (const open of [undefined, photo("a")]) {
    rig.setActivePhoto(open);
    render(
      <>
        <DevelopView />
        <DevelopStatusBar />
      </>,
    );
    cleanup();
  }
  for (const k of rig.asked) keys.add(k);
  return keys;
}

describe("Develop in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("says how to begin in the language in use while no photo is open", () => {
    const fr = locale("fr");
    activate(fakeApi({ language: "fr", messages: fr }).api);
    render(<DevelopView />);
    expect(screen.getByText(fr["No photo selected"])).toBeTruthy();
    expect(screen.getByText(fr["Select a photo in Library to begin editing"])).toBeTruthy();
    expect(screen.queryByText("No photo selected")).toBeNull();
  });
});
