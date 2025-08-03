# Formula Calculator

A TypeScript-based interactive formula calculator that processes spreadsheet-like formulas with cell references and intelligent dependency tracking.

## Features

- **Interactive CLI**: Real-time formula manipulation with an intuitive menu system
- **Smart Dependencies**: Automatic dependency tracking and partial recalculation
- **Formula Syntax**: Support for cell references, basic arithmetic operations, and complex expressions
- **Circular Dependency Detection**: Prevents infinite loops with clear error messages
- **Efficient Updates**: Only recalculates affected cells when values change

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd <dir>

# Install dependencies
pnpm install
# or
npm install
```

## Usage

```bash
# Start the application
pnpm start
# or
npm start
```

The application will prompt you to select a formula file (1-6) and then present an interactive menu:

- **Print formula**: Display current formula state and resolved values
- **Change input**: Update a cell value and recalculate dependencies
- **Show dependency map**: View which cells depend on others
- **Exit**: Close the application

## Formula Syntax

### Basic Values

```
10,20,30,40
```

Simple comma-separated numbers.

### Cell References

```
1,2,={0}+{1}
```

- Cell references use curly braces: `{0}`, `{1}`, etc.
- Zero-based indexing
- Formulas start with `=`

### Supported Operations

- Addition: `+`
- Subtraction: `-`
- Multiplication: `*`
- Division: `/`

### Complex Examples

```
10,20,={0}*2,={1}+{2},={0}/{1}
```

## Project Structure

```
src/
├── index.ts          # Main application and CLI
├── types.ts          # Type definitions
├── utils.ts          # Utility functions
├── MultiMap.ts       # Custom data structure for dependencies
└── formulas/         # Sample formula files
    ├── 1.txt
    ├── 2.txt
    └── ...
```

## Architecture

The calculator uses a sophisticated dependency tracking system:

1. **Formula Parsing**: Converts text formulas into typed data structures
2. **Dependency Mapping**: Builds a graph of cell dependencies
3. **Smart Resolution**: Resolves formulas with circular dependency detection
4. **Partial Updates**: Only recalculates affected cells when values change

## Development

This project uses:

- **TypeScript** for type safety
- **tsx** for development execution
- **pnpm** as the package manager
- **Node.js** for runtime

## Example Session

```
What file to load? 2

Formula: [0: 1], [1: 2], [2: 3]
Formula String: 1,2,={0}+{1}

Menu:
  a. print formula
  b. change input
  c. exit
  d. show dependency map

> b
What index to change? 0
New Value: 10

Resolving only indexes: [0, 2]
Updated formula: [0: 10], [1: 2], [2: 12]
```
