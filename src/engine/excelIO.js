/**
 * Excel Import/Export for ALL Modules — MCDA, Decision Trees, Statistics
 * 
 * MCDA Workbook:
 *   Sheet 1: "Criteria Tree"  — hierarchy with weights
 *   Sheet 2: "Alternatives"   — list of alternatives
 *   Sheet 3: "Scoring Matrix" — scores for each alternative × criterion
 * 
 * Decision Tree Workbook:
 *   Sheet 1: "Decision Tree"  — flattened node rows (id, type, label, value, probability, parentId)
 * 
 * Statistics Workbook:
 *   Sheet 1: "Data"           — x/y data with labels
 *   Sheet 2: "Results"        — computed descriptive stats & regression (read-only reference)
 */
import * as XLSX from 'xlsx';
import { getLeafCriteria, getGlobalWeight, findNode } from './mcda';
import { rollback, NODE_TYPES } from './decisionTree';
import { descriptiveStats, linearRegression } from './statistics';

// ═══════════════════════════════════════════════════════════════
//  MCDA EXPORT / IMPORT
// ═══════════════════════════════════════════════════════════════

function flattenTree(node, depth = 0) {
    const rows = [];
    rows.push({
        'Criterion ID': node.id,
        'Name': node.name,
        'Parent ID': node.parentId || '',
        'Weight (%)': node.weight,
        'Depth': depth,
    });
    for (const child of node.children) {
        rows.push(...flattenTree(child, depth + 1));
    }
    return rows;
}

function buildScoringSheet(tree, alternatives, scores) {
    const leaves = getLeafCriteria(tree);
    const rows = [];
    for (const alt of alternatives) {
        const row = { 'Alternative ID': alt.id, 'Alternative Name': alt.name };
        for (const leaf of leaves) {
            const globalW = getGlobalWeight(tree, leaf.id);
            const colName = `${leaf.name} [${globalW.toFixed(1)}%]`;
            row[colName] = (scores[alt.id] && scores[alt.id][leaf.id]) ?? 0;
        }
        rows.push(row);
    }
    return rows;
}

export function exportToExcel(tree, alternatives, scores, filename = 'MCDA_Model.xlsx') {
    const wb = XLSX.utils.book_new();

    const treeRows = flattenTree(tree);
    const ws1 = XLSX.utils.json_to_sheet(treeRows);
    ws1['!cols'] = [{ wch: 20 }, { wch: 25 }, { wch: 20 }, { wch: 12 }, { wch: 8 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'Criteria Tree');

    const altRows = alternatives.map(a => ({
        'Alternative ID': a.id, 'Name': a.name, 'Color': a.color,
    }));
    const ws2 = XLSX.utils.json_to_sheet(altRows);
    ws2['!cols'] = [{ wch: 20 }, { wch: 25 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'Alternatives');

    const scoringRows = buildScoringSheet(tree, alternatives, scores);
    const ws3 = XLSX.utils.json_to_sheet(scoringRows);
    if (scoringRows.length > 0) {
        const keys = Object.keys(scoringRows[0]);
        ws3['!cols'] = keys.map(k => ({ wch: Math.max(k.length + 2, 14) }));
    }
    XLSX.utils.book_append_sheet(wb, ws3, 'Scoring Matrix');

    XLSX.writeFile(wb, filename);
    return filename;
}

function reconstructTree(rows) {
    const nodeMap = {};
    for (const row of rows) {
        const id = row['Criterion ID'];
        nodeMap[id] = {
            id, name: row['Name'] || id,
            weight: parseFloat(row['Weight (%)']) || 0,
            parentId: row['Parent ID'] || null,
            children: [],
        };
    }
    let root = null;
    for (const id in nodeMap) {
        const node = nodeMap[id];
        if (!node.parentId || node.parentId === '') {
            root = node;
        } else if (nodeMap[node.parentId]) {
            nodeMap[node.parentId].children.push(node);
        }
    }
    return root || { id: 'root', name: 'Goal', weight: 100, parentId: null, children: [] };
}

function parseScores(scoringRows, tree) {
    const leaves = getLeafCriteria(tree);
    const scores = {};
    for (const row of scoringRows) {
        const altId = row['Alternative ID'];
        if (!altId) continue;
        scores[altId] = {};
        for (const key of Object.keys(row)) {
            if (key === 'Alternative ID' || key === 'Alternative Name') continue;
            const match = key.match(/^(.+?)\s*\[/);
            const critName = match ? match[1].trim() : key.trim();
            const leaf = leaves.find(l => l.name === critName);
            if (leaf) {
                scores[altId][leaf.id] = parseFloat(row[key]) || 0;
            }
        }
    }
    return scores;
}

function importMCDA(wb) {
    const treeSheet = wb.Sheets['Criteria Tree'];
    if (!treeSheet) throw new Error('Missing "Criteria Tree" sheet');
    const treeRows = XLSX.utils.sheet_to_json(treeSheet);
    const tree = reconstructTree(treeRows);

    const altSheet = wb.Sheets['Alternatives'];
    if (!altSheet) throw new Error('Missing "Alternatives" sheet');
    const altRows = XLSX.utils.sheet_to_json(altSheet);
    const alternatives = altRows.map(r => ({
        id: r['Alternative ID'], name: r['Name'], color: r['Color'] || '#06b6d4',
    }));

    const scoreSheet = wb.Sheets['Scoring Matrix'];
    if (!scoreSheet) throw new Error('Missing "Scoring Matrix" sheet');
    const scoreRows = XLSX.utils.sheet_to_json(scoreSheet);
    const scores = parseScores(scoreRows, tree);

    return { type: 'mcda', tree, alternatives, scores };
}

// ═══════════════════════════════════════════════════════════════
//  DECISION TREE EXPORT / IMPORT
// ═══════════════════════════════════════════════════════════════

function flattenDTNode(node, parentId = '', depth = 0) {
    const rows = [];
    rows.push({
        'Node ID': node.id,
        'Type': node.type,
        'Label': node.label || '',
        'Value': node.type === NODE_TYPES.TERMINAL ? (node.value || 0) : '',
        'Probability': node.probability !== undefined ? node.probability : '',
        'Parent ID': parentId,
        'Depth': depth,
    });
    for (const child of node.children) {
        rows.push(...flattenDTNode(child, node.id, depth + 1));
    }
    return rows;
}

export function exportDecisionTree(dtree, filename = 'Decision_Tree.xlsx') {
    const wb = XLSX.utils.book_new();

    const rows = flattenDTNode(dtree);
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
        { wch: 22 }, // Node ID
        { wch: 12 }, // Type
        { wch: 25 }, // Label
        { wch: 14 }, // Value
        { wch: 12 }, // Probability
        { wch: 22 }, // Parent ID
        { wch: 8 },  // Depth
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Decision Tree');

    XLSX.writeFile(wb, filename);
    return filename;
}

function reconstructDTree(rows) {
    const nodeMap = {};

    // First pass: create all nodes
    for (const row of rows) {
        const id = row['Node ID'];
        const type = row['Type'] || 'terminal';
        nodeMap[id] = {
            id,
            type,
            label: row['Label'] || '',
            value: row['Value'] !== '' && row['Value'] !== undefined ? parseFloat(row['Value']) || 0 : 0,
            probability: row['Probability'] !== '' && row['Probability'] !== undefined ? parseFloat(row['Probability']) : undefined,
            children: [],
        };
        // Only chance nodes should have probability on themselves
        if (type !== NODE_TYPES.CHANCE && type !== NODE_TYPES.TERMINAL) {
            delete nodeMap[id].probability;
        }
    }

    // Second pass: link children to parents
    let root = null;
    for (const row of rows) {
        const id = row['Node ID'];
        const parentId = row['Parent ID'];
        if (!parentId || parentId === '') {
            root = nodeMap[id];
        } else if (nodeMap[parentId]) {
            nodeMap[parentId].children.push(nodeMap[id]);
        }
    }

    if (root) {
        rollback(root);
    }

    return root || { id: 'dt_root', type: 'decision', label: 'Decision', value: 0, children: [] };
}

function importDecisionTree(wb) {
    const dtSheet = wb.Sheets['Decision Tree'];
    if (!dtSheet) throw new Error('Missing "Decision Tree" sheet');
    const rows = XLSX.utils.sheet_to_json(dtSheet);
    const dtree = reconstructDTree(rows);
    return { type: 'decisionTree', dtree };
}

// ═══════════════════════════════════════════════════════════════
//  STATISTICS EXPORT / IMPORT
// ═══════════════════════════════════════════════════════════════

export function exportStatistics(xData, yData, xLabel = 'X', yLabel = 'Y', filename = 'Statistics_Data.xlsx') {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Data — paired x/y values
    const dataRows = xData.map((x, i) => ({
        [xLabel]: x,
        [yLabel]: yData[i] !== undefined ? yData[i] : '',
    }));
    const wsData = XLSX.utils.json_to_sheet(dataRows);
    wsData['!cols'] = [{ wch: 16 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, wsData, 'Data');

    // Sheet 2: Results — descriptive stats & regression (informational only)
    const stats = descriptiveStats(yData);
    const reg = linearRegression(xData, yData);
    const resultRows = [];
    if (stats) {
        resultRows.push({ 'Metric': 'N', 'Value': stats.n });
        resultRows.push({ 'Metric': 'Mean', 'Value': stats.mean });
        resultRows.push({ 'Metric': 'Median', 'Value': stats.median });
        resultRows.push({ 'Metric': 'Std Dev', 'Value': stats.stdDev });
        resultRows.push({ 'Metric': 'Min', 'Value': stats.min });
        resultRows.push({ 'Metric': 'Max', 'Value': stats.max });
        resultRows.push({ 'Metric': 'Range', 'Value': stats.range });
        resultRows.push({ 'Metric': 'Q1', 'Value': stats.q1 });
        resultRows.push({ 'Metric': 'Q3', 'Value': stats.q3 });
        resultRows.push({ 'Metric': 'Skewness', 'Value': stats.skewness });
    }
    if (reg) {
        resultRows.push({ 'Metric': '---', 'Value': '---' });
        resultRows.push({ 'Metric': 'Regression Equation', 'Value': reg.equation });
        resultRows.push({ 'Metric': 'R²', 'Value': reg.r2 });
        resultRows.push({ 'Metric': 'Correlation (r)', 'Value': reg.r });
        resultRows.push({ 'Metric': 'Std Error', 'Value': reg.se });
        resultRows.push({ 'Metric': 'Slope', 'Value': reg.slope });
        resultRows.push({ 'Metric': 'Intercept', 'Value': reg.intercept });
    }
    // Add labels metadata row
    resultRows.push({ 'Metric': '---', 'Value': '---' });
    resultRows.push({ 'Metric': 'X Label', 'Value': xLabel });
    resultRows.push({ 'Metric': 'Y Label', 'Value': yLabel });

    const wsResults = XLSX.utils.json_to_sheet(resultRows);
    wsResults['!cols'] = [{ wch: 22 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, wsResults, 'Results');

    XLSX.writeFile(wb, filename);
    return filename;
}

function importStatistics(wb) {
    const dataSheet = wb.Sheets['Data'];
    if (!dataSheet) throw new Error('Missing "Data" sheet');
    const rows = XLSX.utils.sheet_to_json(dataSheet);

    if (rows.length === 0) throw new Error('Data sheet is empty');

    // Get column headers (these are the labels)
    const keys = Object.keys(rows[0]);
    const xLabel = keys[0] || 'X';
    const yLabel = keys[1] || 'Y';

    const xData = rows.map(r => parseFloat(r[xLabel])).filter(n => !isNaN(n));
    const yData = rows.map(r => parseFloat(r[yLabel])).filter(n => !isNaN(n));

    // Also try to read labels from Results sheet if available
    let finalXLabel = xLabel;
    let finalYLabel = yLabel;
    const resultsSheet = wb.Sheets['Results'];
    if (resultsSheet) {
        const resultRows = XLSX.utils.sheet_to_json(resultsSheet);
        for (const r of resultRows) {
            if (r['Metric'] === 'X Label') finalXLabel = String(r['Value']);
            if (r['Metric'] === 'Y Label') finalYLabel = String(r['Value']);
        }
    }

    return { type: 'statistics', xData, yData, xLabel: finalXLabel, yLabel: finalYLabel };
}

// ═══════════════════════════════════════════════════════════════
//  UNIFIED IMPORT — auto-detects model type from sheet names
// ═══════════════════════════════════════════════════════════════

/**
 * Detect model type from workbook sheet names
 */
function detectModelType(wb) {
    const sheets = wb.SheetNames;
    if (sheets.includes('Criteria Tree') && sheets.includes('Alternatives')) return 'mcda';
    if (sheets.includes('Decision Tree')) return 'decisionTree';
    if (sheets.includes('Data')) return 'statistics';
    throw new Error(`Unrecognized Excel format. Expected sheets: "Criteria Tree"+"Alternatives" (MCDA), "Decision Tree", or "Data" (Statistics). Found: ${sheets.join(', ')}`);
}

/**
 * Universal import — reads a file and returns typed model data
 * Returns { type, ...modelData }
 */
export function importFromExcel(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const wb = XLSX.read(data, { type: 'array' });
                const modelType = detectModelType(wb);

                let result;
                if (modelType === 'mcda') {
                    result = importMCDA(wb);
                } else if (modelType === 'decisionTree') {
                    result = importDecisionTree(wb);
                } else if (modelType === 'statistics') {
                    result = importStatistics(wb);
                }

                resolve(result);
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsArrayBuffer(file);
    });
}

/**
 * Export to Excel and return the workbook as a Uint8Array (for programmatic use / testing)
 */
export function exportToExcelBuffer(tree, alternatives, scores) {
    const wb = XLSX.utils.book_new();
    const treeRows = flattenTree(tree);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(treeRows), 'Criteria Tree');
    const altRows = alternatives.map(a => ({ 'Alternative ID': a.id, 'Name': a.name, 'Color': a.color }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(altRows), 'Alternatives');
    const scoringRows = buildScoringSheet(tree, alternatives, scores);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(scoringRows), 'Scoring Matrix');
    return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
}
