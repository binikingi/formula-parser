import { readFile, readFileSync } from "fs";
import { getInput } from "./utils";
import { resolve } from "path";
import {
  Calculated,
  CalculatedAtom,
  FixedNumber,
  FormulaCell,
  Operator,
  Reference,
} from "./types";
import { MultiMap } from "./MultiMap";

const FORMULAS_DIR = resolve(__dirname, "formulas");

let resolvedFormula = new Map<number, number>();
let formulaCells: FormulaCell[] = [];
let rawFormulaCells: string[] = [];
// This should help us understand what needs to be cleared after we change a value in specific index
// And then we can resolve only the specific indexes that are dependent of this index
let dependencyMap = new MultiMap<number, number>();

main()
  .catch((error) => {
    console.error(error);
  })
  .then(() => {
    console.log("Done!");
    process.exit();
  });

const actions = ["a", "b", "c", "d"] as const;
type Action = (typeof actions)[number];

async function askForAction(): Promise<Action> {
  const input = await getInput(`Menu:
    a. print formula
    b. change input
    c. exit
    d. show dependency map\n`);

  if (input.length > 1 || !actions.includes(input as any)) {
    throw new Error("Invalid input");
  }

  return input as Action;
}

async function main() {
  const file = (await getInput("What file to load? ")) + ".txt";
  const formula = readFileSync(resolve(FORMULAS_DIR, file), "utf8");

  rawFormulaCells = splitFormulaText(formula);
  loadFormulaCells(rawFormulaCells);
  resolveFomula();

  for (let i = 0; i < formulaCells.length; i++) {
    console.log(
      `Full deps index ${i}: ${uniqueArr(getFullDependencyListOfIndex(i))}`
    );
  }

  let currInput = await askForAction();
  while (currInput !== "c") {
    switch (currInput) {
      case "a":
        console.log("Formula:", formatResolvedFormula());
        console.log("Formula String:", formatFormulaString());
        break;
      case "b":
        const index = parseInt(await getInput("What index to change? "));
        const value = await getInput("New Value: ");
        updateFormulaIndex(index, value);

        break;
      case "d":
        console.log(
          "Dependency Map:",
          [...dependencyMap.entries()].sort((a, b) => a[0] - b[0])
        );
    }
    currInput = await askForAction();
  }
  console.log("Exit!");
}

function loadFormulaCells(rawFormulaCells: string[]) {
  formulaCells = [];
  for (const [index, value] of rawFormulaCells.entries()) {
    rawFormulaCells[index] = value;
    if (value.startsWith("=")) {
      formulaCells[index] = parseCalculated(index, value);
    } else {
      formulaCells[index] = parseFixedNumber(value);
    }
  }
}

function parseFixedNumber(value: string): FixedNumber {
  return {
    type: "FixedNumber",
    value: parseInt(value, 10),
  };
}

function parseCalculated(index: number, value: string): Calculated {
  const atoms: CalculatedAtom[] = [];
  const expr = value.slice(1);
  const matches = [...expr.matchAll(/((\+|-|\/|\*)?(\w|{|})+)/g)].map(
    (m) => m[1]
  );

  if (matches.length === 0) {
    throw new Error(`Not a valid formula on index ${index}`);
  }

  for (const match of matches) {
    let cleanMatch = match;
    let operator: Operator = "+";
    if (/(\+|\-|\*|\/)/g.test(match)) {
      operator = match[0] as Operator;
      cleanMatch = match.slice(1);
    }

    let finalVal: FixedNumber | Reference;
    if (cleanMatch.startsWith("{")) {
      finalVal = {
        type: "Reference",
        to: parseInt(cleanMatch.replace("{", "").replace("}", ""), 10),
      };
    } else {
      finalVal = {
        type: "FixedNumber",
        value: parseInt(cleanMatch, 10),
      };
    }

    atoms.push({
      operator: operator,
      value: finalVal,
    });
  }

  return {
    type: "Calculated",
    atoms,
  };
}

function resolveFomula(indexesToResolve?: number[]) {
  console.log(
    indexesToResolve !== undefined
      ? `Resolving only indexes: ${indexesToResolve}`
      : "Resolving the whole formula"
  );
  if (indexesToResolve !== undefined) {
    for (const index of indexesToResolve) {
      resolvedFormula.delete(index);
    }
  } else {
    resolvedFormula = new Map<number, number>();
  }
  for (const [index, cell] of formulaCells.entries()) {
    if (indexesToResolve === undefined || indexesToResolve.includes(index)) {
      switch (cell.type) {
        case "FixedNumber": {
          // trivial solution
          resolvedFormula.set(index, cell.value);
          break;
        }
        case "Calculated": {
          if (!resolvedFormula.has(index)) {
            resolvedFormula.set(index, resolveCalculatedCell(index, cell));
          }
          break;
        }
      }
    }
  }
  buildDependencyMap();
}

function resolveCalculatedCell(
  index: number,
  cell: Calculated,
  references: number[] = []
): number {
  let currCalc = 0;
  references.push(index);
  for (const atom of cell.atoms) {
    switch (atom.operator) {
      case "*": {
        currCalc *= resolveAtom(atom, references);
        break;
      }
      case "+": {
        currCalc += resolveAtom(atom, references);
        break;
      }
      case "-": {
        currCalc -= resolveAtom(atom, references);
        break;
      }
      case "/": {
        currCalc /= resolveAtom(atom, references);
        break;
      }
    }
  }

  return currCalc;
}

function resolveAtom(atom: CalculatedAtom, references: number[]) {
  switch (atom.value.type) {
    case "FixedNumber": {
      return atom.value.value;
    }
    case "Reference": {
      return resolveReference(atom.value.to, references);
    }
  }
}

function resolveReference(to: number, references: number[]) {
  const resolvedValue = resolvedFormula.get(to);
  if (resolvedValue !== undefined) {
    return resolvedValue;
  }
  const referenced = formulaCells[to];
  switch (referenced.type) {
    case "FixedNumber": {
      resolvedFormula.set(to, referenced.value);
      return referenced.value;
    }
    case "Calculated": {
      if (references.includes(to)) {
        throw new Error(
          `Circular dependency: ${formatDependencyString(references)}`
        );
      }
      const resolvedCalculatedValue = resolveCalculatedCell(
        to,
        referenced,
        references
      );
      resolvedFormula.set(to, resolvedCalculatedValue);
      return resolvedCalculatedValue;
    }
  }
}

function formatDependencyString(references: number[]) {
  const arr = [...references];
  return arr
    .reverse()
    .reduce((curr, acc) => `${acc} -> ${curr}`, `${arr.at(-1)}`);
}

function formatFormulaString(): string {
  return rawFormulaCells.join();
}

function formatResolvedFormula(): string {
  return [...resolvedFormula.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([index, value]) => `[${index}: ${value}]`)
    .join(", ");
}

function splitFormulaText(formula: string): string[] {
  return formula.replaceAll(" ", "").split(",");
}

function buildDependencyMap() {
  dependencyMap = new MultiMap<number, number>();
  for (const [index, cell] of formulaCells.entries()) {
    if (cell.type === "FixedNumber") {
      continue;
    }
    for (const atom of cell.atoms) {
      if (atom.value.type === "FixedNumber") {
        continue;
      }
      dependencyMap.add(atom.value.to, index);
    }
  }
}

function uniqueArr<T>(arr: T[]) {
  return [...new Set(arr)];
}

function getFullDependencyListOfIndex(
  index: number,
  currDeps: number[] = []
): number[] {
  const indexDeps = dependencyMap.get(index);
  for (const dep of indexDeps) {
    currDeps.push(dep, ...getFullDependencyListOfIndex(dep, currDeps));
  }

  return currDeps;
}

function updateFormulaIndex(index: number, value: string) {
  const indexesToResolve = [index, ...getFullDependencyListOfIndex(index)];
  rawFormulaCells[index] = value;
  loadFormulaCells(rawFormulaCells);
  resolveFomula(indexesToResolve);
}
