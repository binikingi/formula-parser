export type FormulaCell = Calculated | FixedNumber;

export type Calculated = {
  type: "Calculated";
  atoms: CalculatedAtom[];
};

export type Operator = "+" | "-" | "*" | "/";

export type CalculatedAtom = {
  operator: Operator;
  value: FixedNumber | Reference;
};

export type Reference = {
  type: "Reference";
  to: number;
};

export type FixedNumber = {
  type: "FixedNumber";
  value: number;
};
