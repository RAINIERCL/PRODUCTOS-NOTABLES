import { Challenge, PolynomialTerms } from "../types";

type ChallengeCategory = 'tcp' | 'diffSquares' | 'commonFactor' | 'general';

interface ChallengeSpec {
  type: 'product' | 'factorization';
  category: ChallengeCategory;
  a: number;
  b: number;
  reverseOrder?: boolean;
}

// Formats Ax^2 + Bx + C nicely
const formatPolynomial = ({ x2, x, unit }: PolynomialTerms): string => {
  let result = "";

  if (x2 !== 0) {
    if (x2 === -1) result += "-x²";
    else if (x2 === 1) result += "x²";
    else result += `${x2}x²`;
  }

  if (x !== 0) {
    const sign = x > 0 ? (result ? " + " : "") : " - ";
    const val = Math.abs(x) === 1 ? "" : Math.abs(x);
    result += `${sign}${val}x`;
  }

  if (unit !== 0) {
    const sign = unit > 0 ? (result ? " + " : "") : " - ";
    result += `${sign}${Math.abs(unit)}`;
  } else if (result === "") {
    return "0";
  }

  return result;
};

const formatBinomial = (constant: number): string => {
  const sign = constant >= 0 ? "+" : "-";
  return `(x ${sign} ${Math.abs(constant)})`;
};

const buildChallenge = (spec: ChallengeSpec): Challenge => {
  const { type, category, a, b, reverseOrder } = spec;
  const expected: PolynomialTerms = {
    x2: 1,
    x: a + b,
    unit: a * b,
  };
  const expanded = formatPolynomial(expected);

  let factored = "";
  if (category === 'tcp') {
    factored = `${formatBinomial(a)}²`;
  } else if (category === 'commonFactor') {
    factored = `x${formatBinomial(b)}`;
  } else if (reverseOrder) {
    factored = `${formatBinomial(b)}${formatBinomial(a)}`;
  } else {
    factored = `${formatBinomial(a)}${formatBinomial(b)}`;
  }

  let description = "";
  if (type === 'product') {
    if (category === 'tcp') description = "Desarrolla el Trinomio Cuadrado Perfecto.";
    else if (category === 'diffSquares') description = "Multiplica los binomios conjugados.";
    else if (category === 'commonFactor') description = "Multiplica el monomio por el binomio.";
    else description = "Realiza el producto de la forma (x+a)(x+b).";
  } else {
    if (category === 'tcp') description = "Factoriza el Trinomio Cuadrado Perfecto.";
    else if (category === 'diffSquares') description = "Factoriza la diferencia de cuadrados.";
    else if (category === 'commonFactor') description = "Factoriza por factor común.";
    else description = "Factoriza el trinomio de la forma x²+bx+c.";
  }

  return {
    expression: type === 'product' ? factored : expanded,
    target: expanded,
    description,
    type,
    category,
    expected,
  };
};

// Banco curado de 72 ejercicios distintos (TCP, diferencia de cuadrados, factor común y productos notables)
const CHALLENGE_SPECS: ChallengeSpec[] = [
  // Trinomio Cuadrado Perfecto - Producto (10)
  { type: 'product', category: 'tcp', a: 1, b: 1 },
  { type: 'product', category: 'tcp', a: -1, b: -1 },
  { type: 'product', category: 'tcp', a: 2, b: 2 },
  { type: 'product', category: 'tcp', a: -2, b: -2 },
  { type: 'product', category: 'tcp', a: 3, b: 3 },
  { type: 'product', category: 'tcp', a: -3, b: -3 },
  { type: 'product', category: 'tcp', a: 4, b: 4 },
  { type: 'product', category: 'tcp', a: -4, b: -4 },
  { type: 'product', category: 'tcp', a: 5, b: 5 },
  { type: 'product', category: 'tcp', a: -5, b: -5 },

  // Trinomio Cuadrado Perfecto - Factorización (10)
  { type: 'factorization', category: 'tcp', a: 1, b: 1 },
  { type: 'factorization', category: 'tcp', a: -1, b: -1 },
  { type: 'factorization', category: 'tcp', a: 2, b: 2 },
  { type: 'factorization', category: 'tcp', a: -2, b: -2 },
  { type: 'factorization', category: 'tcp', a: 3, b: 3 },
  { type: 'factorization', category: 'tcp', a: -3, b: -3 },
  { type: 'factorization', category: 'tcp', a: 4, b: 4 },
  { type: 'factorization', category: 'tcp', a: -4, b: -4 },
  { type: 'factorization', category: 'tcp', a: 5, b: 5 },
  { type: 'factorization', category: 'tcp', a: -5, b: -5 },

  // Diferencia de Cuadrados / Binomios Conjugados - Producto (10)
  { type: 'product', category: 'diffSquares', a: 1, b: -1 },
  { type: 'product', category: 'diffSquares', a: 2, b: -2 },
  { type: 'product', category: 'diffSquares', a: 3, b: -3 },
  { type: 'product', category: 'diffSquares', a: 4, b: -4 },
  { type: 'product', category: 'diffSquares', a: 5, b: -5 },
  { type: 'product', category: 'diffSquares', a: 6, b: -6 },
  { type: 'product', category: 'diffSquares', a: 2, b: -2, reverseOrder: true },
  { type: 'product', category: 'diffSquares', a: 3, b: -3, reverseOrder: true },
  { type: 'product', category: 'diffSquares', a: 4, b: -4, reverseOrder: true },
  { type: 'product', category: 'diffSquares', a: 5, b: -5, reverseOrder: true },

  // Diferencia de Cuadrados - Factorización (6)
  { type: 'factorization', category: 'diffSquares', a: 1, b: -1 },
  { type: 'factorization', category: 'diffSquares', a: 2, b: -2 },
  { type: 'factorization', category: 'diffSquares', a: 3, b: -3 },
  { type: 'factorization', category: 'diffSquares', a: 4, b: -4 },
  { type: 'factorization', category: 'diffSquares', a: 5, b: -5 },
  { type: 'factorization', category: 'diffSquares', a: 6, b: -6 },

  // Factor común / Monomio por binomio - Producto (6)
  { type: 'product', category: 'commonFactor', a: 0, b: 1 },
  { type: 'product', category: 'commonFactor', a: 0, b: 2 },
  { type: 'product', category: 'commonFactor', a: 0, b: 3 },
  { type: 'product', category: 'commonFactor', a: 0, b: 4 },
  { type: 'product', category: 'commonFactor', a: 0, b: -2 },
  { type: 'product', category: 'commonFactor', a: 0, b: -3 },

  // Factor común - Factorización (6)
  { type: 'factorization', category: 'commonFactor', a: 0, b: 1 },
  { type: 'factorization', category: 'commonFactor', a: 0, b: 2 },
  { type: 'factorization', category: 'commonFactor', a: 0, b: 3 },
  { type: 'factorization', category: 'commonFactor', a: 0, b: 4 },
  { type: 'factorization', category: 'commonFactor', a: 0, b: -2 },
  { type: 'factorization', category: 'commonFactor', a: 0, b: -3 },

  // Productos de la forma (x+a)(x+b) - Producto (12)
  { type: 'product', category: 'general', a: 1, b: 2 },
  { type: 'product', category: 'general', a: 1, b: 3 },
  { type: 'product', category: 'general', a: 2, b: 3 },
  { type: 'product', category: 'general', a: 1, b: 4 },
  { type: 'product', category: 'general', a: 2, b: 4 },
  { type: 'product', category: 'general', a: -1, b: -2 },
  { type: 'product', category: 'general', a: -1, b: -3 },
  { type: 'product', category: 'general', a: -2, b: -3 },
  { type: 'product', category: 'general', a: 2, b: -1 },
  { type: 'product', category: 'general', a: 3, b: -1 },
  { type: 'product', category: 'general', a: 3, b: -2 },
  { type: 'product', category: 'general', a: 1, b: -3 },

  // Trinomios x²+bx+c - Factorización (12)
  { type: 'factorization', category: 'general', a: 1, b: 5 },
  { type: 'factorization', category: 'general', a: 3, b: 4 },
  { type: 'factorization', category: 'general', a: 2, b: 5 },
  { type: 'factorization', category: 'general', a: -2, b: -4 },
  { type: 'factorization', category: 'general', a: -1, b: -4 },
  { type: 'factorization', category: 'general', a: -3, b: -4 },
  { type: 'factorization', category: 'general', a: 4, b: -1 },
  { type: 'factorization', category: 'general', a: 4, b: -2 },
  { type: 'factorization', category: 'general', a: 2, b: -3 },
  { type: 'factorization', category: 'general', a: 1, b: -4 },
  { type: 'factorization', category: 'general', a: 2, b: -4 },
  { type: 'factorization', category: 'general', a: 1, b: -2 },
];

export const CHALLENGE_BANK: Challenge[] = CHALLENGE_SPECS.map(buildChallenge);

export type ChallengeModeFilter = 'all' | 'product' | 'factorization';
export type ChallengeCategoryFilter = 'all' | ChallengeCategory;

export const getChallengeLabel = (challenge: Challenge): string => {
  const modeLabel = challenge.type === 'product' ? 'Producto' : 'Factorización';
  switch (challenge.category) {
    case 'tcp':
      return `${challenge.type === 'product' ? 'Binomio al cuadrado' : 'TCP'} · ${modeLabel}`;
    case 'diffSquares':
      return `${challenge.type === 'product' ? 'Binomios conjugados' : 'Dif. de cuadrados'} · ${modeLabel}`;
    case 'commonFactor':
      return `Factor común · ${modeLabel}`;
    case 'general':
      return `${challenge.type === 'product' ? 'Término común' : 'Trinomio x²+bx+c'} · ${modeLabel}`;
    default:
      return modeLabel;
  }
};

export const getFilteredChallenges = (
  mode: ChallengeModeFilter = 'all',
  category: ChallengeCategoryFilter = 'all'
): Challenge[] => {
  return CHALLENGE_BANK.filter(c => {
    const matchesMode = mode === 'all' || c.type === mode;
    const matchesCategory = category === 'all' || c.category === category;
    return matchesMode && matchesCategory;
  });
};

// Selecciona un desafío aleatorio sin repetir dentro del filtro activo
export const generateAlgebraChallenge = async (
  excludeList: string[] = [],
  mode: ChallengeModeFilter = 'all',
  category: ChallengeCategoryFilter = 'all'
): Promise<Challenge> => {
  const filteredBank = getFilteredChallenges(mode, category);
  const baseBank = filteredBank.length > 0 ? filteredBank : CHALLENGE_BANK;
  const excludedSet = new Set(excludeList);
  let pool = baseBank.filter(c => !excludedSet.has(c.expression));

  if (pool.length === 0) {
    const lastExpression = excludeList[excludeList.length - 1];
    pool = baseBank.filter(c => c.expression !== lastExpression);
    if (pool.length === 0) pool = baseBank;
  }

  const index = Math.floor(Math.random() * pool.length);
  return pool[index];
};

// Convierte cualquier expresión polinomial simple en sus coeficientes { x2, x, unit }
const parsePolynomial = (expr: string): PolynomialTerms => {
  const cleaned = expr.replace(/\s+/g, '').replace(/−/g, '-').replace(/\^2/g, '²');
  if (!cleaned || cleaned === '0') return { x2: 0, x: 0, unit: 0 };

  const tokens = cleaned.match(/[+-]?[^+-]+/g) || [];
  let x2 = 0;
  let x = 0;
  let unit = 0;

  for (const token of tokens) {
    if (token.includes('x²')) {
      const coef = token.replace('x²', '');
      x2 += coef === '' || coef === '+' ? 1 : coef === '-' ? -1 : Number(coef);
    } else if (token.includes('x')) {
      const coef = token.replace('x', '');
      x += coef === '' || coef === '+' ? 1 : coef === '-' ? -1 : Number(coef);
    } else {
      const val = Number(token);
      if (!Number.isNaN(val)) unit += val;
    }
  }

  return { x2, x, unit };
};

const getExpectedTerms = (challengeOrProblem: Challenge | string): PolynomialTerms => {
  if (typeof challengeOrProblem !== 'string') {
    if (challengeOrProblem.expected) return challengeOrProblem.expected;
    return parsePolynomial(challengeOrProblem.target);
  }

  const match = CHALLENGE_BANK.find(
    c => c.expression === challengeOrProblem || c.target === challengeOrProblem
  );
  if (match?.expected) return match.expected;
  return parsePolynomial(challengeOrProblem);
};

const SUCCESS_MESSAGES = [
  "¡Excelente trabajo! Tu modelo coincide exactamente con",
  "¡Muy bien! Representaste correctamente",
  "¡Correcto! Lograste construir",
];

// Verificación matemática interna instantánea (sin esperar respuesta de IA)
export const checkSolutionConcept = (
  userInput: string | PolynomialTerms,
  challengeOrProblem: Challenge | string
): { feedback: string; isCorrect: boolean } => {
  const actual = typeof userInput === 'string' ? parsePolynomial(userInput) : userInput;
  const expected = getExpectedTerms(challengeOrProblem);
  const targetLabel = formatPolynomial(expected);
  const category = typeof challengeOrProblem === 'string' ? undefined : challengeOrProblem.category;

  if (actual.x2 === 0 && actual.x === 0 && actual.unit === 0) {
    return {
      isCorrect: false,
      feedback: "Coloca fichas en el área de trabajo para representar la expresión.",
    };
  }

  if (
    actual.x2 === expected.x2 &&
    actual.x === expected.x &&
    actual.unit === expected.unit
  ) {
    const prefix = SUCCESS_MESSAGES[Math.floor(Math.random() * SUCCESS_MESSAGES.length)];
    return {
      isCorrect: true,
      feedback: `${prefix} ${targetLabel}.`,
    };
  }

  const hints: string[] = [];

  if (actual.x2 !== expected.x2) {
    if (actual.x2 === -expected.x2) {
      hints.push("Cambia el signo de tus fichas x².");
    } else if (actual.x2 < expected.x2) {
      const diff = expected.x2 - actual.x2;
      hints.push(`Te ${diff === 1 ? 'falta 1 ficha' : `faltan ${diff} fichas`} de x².`);
    } else {
      const diff = actual.x2 - expected.x2;
      hints.push(`Te ${diff === 1 ? 'sobra 1 ficha' : `sobran ${diff} fichas`} de x².`);
    }
  }

  if (actual.x !== expected.x) {
    if (category === 'diffSquares' && expected.x === 0) {
      hints.push("En una diferencia de cuadrados las fichas x y -x deben cancelarse (pares cero).");
    } else if (actual.x === -expected.x && expected.x !== 0) {
      hints.push("Revisa el signo de tus fichas x.");
    } else if (actual.x < expected.x) {
      const diff = expected.x - actual.x;
      hints.push(`Te ${diff === 1 ? 'falta 1 ficha' : `faltan ${diff} fichas`} de x (o ajusta su signo).`);
    } else {
      const diff = actual.x - expected.x;
      hints.push(`Te ${diff === 1 ? 'sobra 1 ficha' : `sobran ${diff} fichas`} de x (o ajusta su signo).`);
    }
  }

  if (actual.unit !== expected.unit) {
    if (actual.unit === -expected.unit && expected.unit !== 0) {
      hints.push("Revisa el signo de tus fichas de unidad (1 / -1).");
    } else if (actual.unit < expected.unit) {
      const diff = expected.unit - actual.unit;
      hints.push(`Ajusta tus unidades: suma ${diff === 1 ? '1 unidad positiva' : `${diff} unidades positivas`} (o quita negativas).`);
    } else {
      const diff = actual.unit - expected.unit;
      hints.push(`Ajusta tus unidades: te ${diff === 1 ? 'sobra 1 unidad' : `sobran ${diff} unidades`} positivas (o faltan negativas).`);
    }
  }

  return {
    isCorrect: false,
    feedback: hints[0] || "Revisa tus fichas e intenta de nuevo.",
  };
};
