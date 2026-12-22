import { MAX_INT4, parseAmountToMinor } from "@/lib/money";
import type { Currency } from "@/lib/domain/schemas";

type Token =
  | { kind: "number"; value: number }
  | { kind: "op"; value: "+" | "-" | "*" | "/" }
  | { kind: "lparen" }
  | { kind: "rparen" };

const MAX_TOKENS = 120;
const MAX_MAJOR = MAX_INT4 / 100;

function normalizeNumberLiteral(raw: string): string {
  const hasComma = raw.includes(",");
  const hasDot = raw.includes(".");
  if (hasComma && hasDot) {
    // es-AR/UY: 1.234,56
    return raw.replace(/\./g, "").replace(",", ".");
  }
  if (hasComma) {
    // 12,50 = 12.50 ; 1,234 = 1234 (miles)
    const parts = raw.split(",");
    if (parts.length === 2 && parts[1].length === 3) {
      return parts.join("");
    }
    return raw.replace(",", ".");
  }
  if (hasDot) {
    // 1.234 = 1234 (miles); 1.23 = 1.23 (decimal)
    const parts = raw.split(".");
    if (parts.length === 2 && parts[1].length === 3) {
      return parts.join("");
    }
    if (parts.length > 2 && parts.slice(1).every((p) => p.length === 3)) {
      return parts.join("");
    }
  }
  return raw;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.,]/.test(ch)) {
      const start = i;
      while (i < input.length && /[0-9.,]/.test(input[i])) i++;
      const value = Number(normalizeNumberLiteral(input.slice(start, i)));
      if (!Number.isFinite(value)) return [];
      tokens.push({ kind: "number", value });
    } else if (ch === "+" || ch === "-" || ch === "*" || ch === "/") {
      tokens.push({ kind: "op", value: ch });
      i++;
    } else if (ch === "(") {
      tokens.push({ kind: "lparen" });
      i++;
    } else if (ch === ")") {
      tokens.push({ kind: "rparen" });
      i++;
    } else {
      return [];
    }
    if (tokens.length > MAX_TOKENS) return [];
  }
  return tokens;
}

export function evaluateAmountExpression(
  input: string,
  currency: Currency = "UYU"
): number | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 200) return null;
  const tokens = tokenize(trimmed);
  if (tokens.length === 0) return null;

  let pos = 0;
  const peek = () => tokens[pos];

  function parseExpression(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    while (
      peek()?.kind === "op" &&
      (peek() as { value: string }).value !== "*" &&
      (peek() as { value: string }).value !== "/"
    ) {
      const op = (tokens[pos++] as { value: "+" | "-" }).value;
      const right = parseTerm();
      if (right === null) return null;
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number | null {
    let left = parseFactor();
    if (left === null) return null;
    while (
      peek()?.kind === "op" &&
      ((peek() as { value: string }).value === "*" ||
        (peek() as { value: string }).value === "/")
    ) {
      const op = (tokens[pos++] as { value: "*" | "/" }).value;
      const right = parseFactor();
      if (right === null) return null;
      if (op === "/" && right === 0) return null;
      left = op === "*" ? left * right : left / right;
    }
    return left;
  }

  function parseFactor(): number | null {
    const token = peek();
    if (!token) return null;
    if (token.kind === "number") {
      pos++;
      return token.value;
    }
    if (token.kind === "op" && (token.value === "+" || token.value === "-")) {
      pos++;
      const inner = parseFactor();
      if (inner === null) return null;
      return token.value === "-" ? -inner : inner;
    }
    if (token.kind === "lparen") {
      pos++;
      const inner = parseExpression();
      if (inner === null || peek()?.kind !== "rparen") return null;
      pos++;
      return inner;
    }
    return null;
  }

  const result = parseExpression();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) {
    return null;
  }
  if (Math.abs(result) > MAX_MAJOR) return null;

  return parseAmountToMinor(result.toFixed(2), currency);
}
