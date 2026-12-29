import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { home } from "./home";
import { pages } from "./pages";

/** Every `.ts` and `.tsx` file under `dir`, skipping tests and local-only dev pages. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "dev" ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

const files = sourceFiles(join(process.cwd(), "src")).map((path) => ({ path, text: readFileSync(path, "utf8") }));

describe("site copy", () => {
  it("never ends a heading in a period", () => {
    const headings = [
      ...Object.values(pages).map((page) => page.heading),
      home.hero.title,
      home.friday.title,
      home.believe.title,
    ];
    expect(headings.filter((heading) => heading.endsWith("."))).toEqual([]);

    // Plain text written straight into a heading tag, like <h1>Wrong room.</h1>.
    const literal = files.flatMap(({ text }) =>
      [...text.matchAll(/<h[1-6][^>]*>\s*([^<{]+?)\s*<\/h[1-6]>/g)].map((match) => match[1]),
    );
    expect(literal.filter((heading) => heading.endsWith("."))).toEqual([]);
  });

  it("leaves out the filler words", () => {
    const filler = /\bsorted\b|\bjourney\b|\bvibrant\b|\bcommunity\b|don't miss a thing|everything you need|fuel the mission/i;
    expect(files.filter(({ text }) => filler.test(text)).map(({ path }) => path)).toEqual([]);
  });

  it("calls Fridays just youth, and never assumes anyone is in college", () => {
    // Nobody says "youth night", and plenty of people who come aren't in school.
    const wrong = /youth night|college students/i;
    expect(files.filter(({ text }) => wrong.test(text)).map(({ path }) => path)).toEqual([]);
  });

  it("says food or snacks, never pizza, since the food changes", () => {
    expect(files.filter(({ text }) => /\bpizza\b/i.test(text)).map(({ path }) => path)).toEqual([]);
  });

  it("never asks anyone to reload the page, which the portal on a home screen can't do", () => {
    // Comments can still talk about reloads.
    const told = files.flatMap(({ path, text }) =>
      text
        .split("\n")
        .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line) && /\b(reload|refresh) the page\b/i.test(line))
        .map((line) => `${path}: ${line.trim()}`),
    );
    expect(told).toEqual([]);
  });
});
