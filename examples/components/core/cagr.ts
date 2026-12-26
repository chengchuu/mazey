import {
  calculateCAGR,
  formatPercentage,
  formatDate,
  subYears,
} from "../../../src";

import type { ExampleResult } from "./example-result";

export interface CAGRExampleValue {
  decimal: number;
  percentage: string;
}

export interface CAGRExampleValues {
  start: string;
  end: string;
  totalReturn: string;
}

export function createCAGRExampleValues(now: Date): CAGRExampleValues {
  return {
    start: formatDate(subYears(now, 10), "yyyy-MM-dd"),
    end: formatDate(now, "yyyy-MM-dd"),
    totalReturn: "50.2%",
  };
}

export function calculateCAGRExample(
  start: string,
  end: string,
  totalReturn: string
): ExampleResult<CAGRExampleValue> {
  try {
    const decimal = calculateCAGR(start, end, totalReturn);
    if (!Number.isFinite(decimal * 100)) {
      throw new RangeError(
        "The annualized percentage is too large to display."
      );
    }
    return {
      value: {
        decimal,
        percentage: formatPercentage(decimal, 2),
      },
      error: null,
    };
  } catch (cause) {
    if (!(cause instanceof TypeError || cause instanceof RangeError))
      throw cause;
    return {
      value: null,
      error: `The CAGR example could not run: ${cause.message}`,
    };
  }
}
