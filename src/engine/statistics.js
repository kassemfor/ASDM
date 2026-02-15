// Statistics Engine — Descriptive Stats, Regression, Distributions

/**
 * Descriptive Statistics
 */
export function descriptiveStats(data) {
    if (!data || data.length === 0) return null;

    const n = data.length;
    const sorted = [...data].sort((a, b) => a - b);
    const sum = data.reduce((s, v) => s + v, 0);
    const mean = sum / n;

    // Median
    const mid = Math.floor(n / 2);
    const median = n % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

    // Mode
    const freq = {};
    data.forEach(v => { freq[v] = (freq[v] || 0) + 1; });
    const maxFreq = Math.max(...Object.values(freq));
    const modes = Object.keys(freq).filter(k => freq[k] === maxFreq).map(Number);
    const mode = maxFreq > 1 ? modes[0] : null;

    // Variance & Std Dev (sample)
    const variance = data.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / (n - 1 || 1);
    const stdDev = Math.sqrt(variance);

    // Range
    const min = sorted[0];
    const max = sorted[n - 1];
    const range = max - min;

    // Quartiles
    const q1 = percentile(sorted, 25);
    const q3 = percentile(sorted, 75);
    const iqr = q3 - q1;

    // Skewness
    const skewness = data.reduce((s, v) => s + Math.pow((v - mean) / stdDev, 3), 0) / n;

    return {
        n, mean, median, mode, variance, stdDev,
        min, max, range, q1, q3, iqr, skewness, sum,
    };
}

function percentile(sorted, p) {
    const idx = (p / 100) * (sorted.length - 1);
    const lower = Math.floor(idx);
    const upper = Math.ceil(idx);
    if (lower === upper) return sorted[lower];
    return sorted[lower] + (sorted[upper] - sorted[lower]) * (idx - lower);
}

/**
 * Simple Linear Regression: y = a + bx
 */
export function linearRegression(xData, yData) {
    if (!xData || !yData || xData.length !== yData.length || xData.length < 2) return null;

    const n = xData.length;
    const sumX = xData.reduce((s, v) => s + v, 0);
    const sumY = yData.reduce((s, v) => s + v, 0);
    const sumXY = xData.reduce((s, v, i) => s + v * yData[i], 0);
    const sumX2 = xData.reduce((s, v) => s + v * v, 0);
    const sumY2 = yData.reduce((s, v) => s + v * v, 0);

    const b = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const a = (sumY - b * sumX) / n;

    // R-squared
    const meanY = sumY / n;
    const ssTotal = yData.reduce((s, v) => s + Math.pow(v - meanY, 2), 0);
    const ssResidual = yData.reduce((s, v, i) => s + Math.pow(v - (a + b * xData[i]), 2), 0);
    const r2 = ssTotal > 0 ? 1 - ssResidual / ssTotal : 0;

    // Correlation coefficient
    const r = Math.sqrt(r2) * (b >= 0 ? 1 : -1);

    // Standard error
    const se = Math.sqrt(ssResidual / (n - 2));

    // Predicted values
    const predicted = xData.map(x => a + b * x);

    // Residuals
    const residuals = yData.map((y, i) => y - predicted[i]);

    return {
        slope: b,
        intercept: a,
        r2,
        r,
        se,
        predicted,
        residuals,
        equation: `y = ${a.toFixed(2)} + ${b.toFixed(2)}x`,
        forecast: (x) => a + b * x,
    };
}

/**
 * Generate histogram bins
 */
export function histogram(data, numBins = 10) {
    if (!data || data.length === 0) return [];

    const min = Math.min(...data);
    const max = Math.max(...data);
    const binWidth = (max - min) / numBins || 1;

    const bins = [];
    for (let i = 0; i < numBins; i++) {
        const lower = min + i * binWidth;
        const upper = lower + binWidth;
        const count = data.filter(v => v >= lower && (i === numBins - 1 ? v <= upper : v < upper)).length;
        bins.push({
            lower: Math.round(lower * 100) / 100,
            upper: Math.round(upper * 100) / 100,
            count,
            frequency: count / data.length,
            label: `${lower.toFixed(1)}-${upper.toFixed(1)}`,
        });
    }

    return bins;
}

/**
 * Normal Distribution PDF
 */
export function normalPDF(x, mean = 0, stdDev = 1) {
    const coeff = 1 / (stdDev * Math.sqrt(2 * Math.PI));
    const exponent = -Math.pow(x - mean, 2) / (2 * Math.pow(stdDev, 2));
    return coeff * Math.exp(exponent);
}

/**
 * Generate normal distribution curve points
 */
export function normalCurve(mean, stdDev, points = 100) {
    const data = [];
    const start = mean - 4 * stdDev;
    const end = mean + 4 * stdDev;
    const step = (end - start) / points;

    for (let x = start; x <= end; x += step) {
        data.push({ x: Math.round(x * 100) / 100, y: normalPDF(x, mean, stdDev) });
    }

    return data;
}

/**
 * Z-score
 */
export function zScore(x, mean, stdDev) {
    return (x - mean) / stdDev;
}

/**
 * Confidence interval for mean
 */
export function confidenceInterval(data, confidenceLevel = 0.95) {
    const stats = descriptiveStats(data);
    if (!stats) return null;

    // Z-values for common confidence levels
    const zValues = { 0.90: 1.645, 0.95: 1.96, 0.99: 2.576 };
    const z = zValues[confidenceLevel] || 1.96;

    const marginOfError = z * (stats.stdDev / Math.sqrt(stats.n));

    return {
        mean: stats.mean,
        lower: stats.mean - marginOfError,
        upper: stats.mean + marginOfError,
        marginOfError,
        confidenceLevel,
    };
}

/**
 * Parse CSV-like data string into arrays
 */
export function parseData(text) {
    const lines = text.trim().split('\n').filter(l => l.trim());
    const data = lines.map(l => l.split(/[,\t\s]+/).map(Number).filter(n => !isNaN(n)));
    return data;
}

/**
 * Correlation matrix for multiple variables
 */
export function correlationMatrix(datasets) {
    const n = datasets.length;
    const matrix = Array(n).fill(null).map(() => Array(n).fill(0));

    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if (i === j) {
                matrix[i][j] = 1;
            } else {
                const reg = linearRegression(datasets[i], datasets[j]);
                matrix[i][j] = reg ? reg.r : 0;
            }
        }
    }

    return matrix;
}
