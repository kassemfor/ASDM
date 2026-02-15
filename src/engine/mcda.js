// V.I.S.A MCDA Engine — Multi-Criteria Decision Analysis core logic

/**
 * Create a new criteria tree node
 */
export function createCriterion(name, weight = 0, parentId = null) {
    return {
        id: 'c_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        name,
        weight,
        parentId,
        children: [],
    };
}

/**
 * Build a default criteria tree with some starter criteria
 */
export function createDefaultTree() {
    const root = { id: 'root', name: 'Goal', weight: 100, parentId: null, children: [] };
    return root;
}

/**
 * Add a child criterion to a parent
 */
export function addCriterion(tree, parentId, name) {
    const newCrit = createCriterion(name, 0, parentId);
    const parent = findNode(tree, parentId);
    if (parent) {
        parent.children.push(newCrit);
        normalizeWeights(parent.children);
    }
    return newCrit;
}

/**
 * Remove a criterion from the tree
 */
export function removeCriterion(tree, nodeId) {
    if (nodeId === 'root') return false;
    const parent = findParent(tree, nodeId);
    if (parent) {
        parent.children = parent.children.filter(c => c.id !== nodeId);
        if (parent.children.length > 0) normalizeWeights(parent.children);
    }
    return true;
}

/**
 * Find a node by id in the tree
 */
export function findNode(tree, nodeId) {
    if (tree.id === nodeId) return tree;
    for (const child of tree.children) {
        const found = findNode(child, nodeId);
        if (found) return found;
    }
    return null;
}

/**
 * Find parent of a node
 */
export function findParent(tree, nodeId) {
    for (const child of tree.children) {
        if (child.id === nodeId) return tree;
        const found = findParent(child, nodeId);
        if (found) return found;
    }
    return null;
}

/**
 * Normalize weights of sibling nodes to sum to 100
 */
export function normalizeWeights(siblings) {
    if (siblings.length === 0) return;
    const equal = 100 / siblings.length;
    siblings.forEach(s => { s.weight = Math.round(equal * 10) / 10; });
    // Fix rounding
    const total = siblings.reduce((s, c) => s + c.weight, 0);
    if (total !== 100 && siblings.length > 0) {
        siblings[0].weight = Math.round((siblings[0].weight + (100 - total)) * 10) / 10;
    }
}

/**
 * Get all leaf criteria (criteria with no children)
 */
export function getLeafCriteria(tree) {
    const leaves = [];
    function walk(node) {
        if (node.children.length === 0 && node.id !== 'root') {
            leaves.push(node);
        }
        node.children.forEach(walk);
    }
    walk(tree);
    return leaves;
}

/**
 * Get all criteria as flat list
 */
export function getAllCriteria(tree) {
    const all = [];
    function walk(node) {
        if (node.id !== 'root') all.push(node);
        node.children.forEach(walk);
    }
    walk(tree);
    return all;
}

/**
 * Compute Global Weight of a criterion (product of weights through path to root)
 */
export function getGlobalWeight(tree, nodeId) {
    const path = getPathToRoot(tree, nodeId);
    let globalWeight = 1;
    for (const node of path) {
        globalWeight *= (node.weight / 100);
    }
    return globalWeight * 100;
}

/**
 * Get path from a node to root
 */
function getPathToRoot(tree, nodeId) {
    const path = [];
    let current = findNode(tree, nodeId);
    while (current && current.id !== 'root') {
        path.unshift(current);
        current = findParent(tree, current.id);
        if (current) {
            const parent = findParent(tree, current.id);
            if (!parent && current.id !== 'root') break;
        }
    }
    return path;
}

/**
 * Compute weighted scores for all alternatives
 * Returns: [{ alternativeId, totalScore, criteriaScores: { criterionId: weightedScore } }]
 */
export function computeScores(tree, alternatives, scores) {
    const leaves = getLeafCriteria(tree);

    return alternatives.map(alt => {
        let totalScore = 0;
        const criteriaScores = {};

        leaves.forEach(leaf => {
            const globalW = getGlobalWeight(tree, leaf.id) / 100;
            const rawScore = (scores[alt.id] && scores[alt.id][leaf.id]) || 0;
            const normalizedScore = rawScore; // 0-100 scale
            const weightedScore = normalizedScore * globalW;
            criteriaScores[leaf.id] = weightedScore;
            totalScore += weightedScore;
        });

        return {
            alternativeId: alt.id,
            name: alt.name,
            totalScore: Math.round(totalScore * 100) / 100,
            criteriaScores,
        };
    });
}

/**
 * Sensitivity Analysis: compute scores at different weight values for a specific criterion
 * Returns: array of { weight, scores: [{ altId, score }] }
 */
export function sensitivityAnalysis(tree, alternatives, scores, criterionId, steps = 20) {
    const results = [];
    const originalWeight = findNode(tree, criterionId)?.weight || 0;
    const parent = findParent(tree, criterionId);
    if (!parent) return results;

    const siblings = parent.children;
    const otherSiblings = siblings.filter(s => s.id !== criterionId);
    const totalOtherOriginal = otherSiblings.reduce((s, c) => s + c.weight, 0);

    for (let i = 0; i <= steps; i++) {
        const testWeight = (100 / steps) * i;
        const remaining = 100 - testWeight;

        // Temporarily set weights
        const node = findNode(tree, criterionId);
        node.weight = testWeight;

        otherSiblings.forEach(sib => {
            if (totalOtherOriginal > 0) {
                sib.weight = (sib.weight / totalOtherOriginal) * remaining;
            } else {
                sib.weight = remaining / otherSiblings.length;
            }
        });

        const computed = computeScores(tree, alternatives, scores);
        results.push({
            weight: Math.round(testWeight),
            scores: computed.map(c => ({ altId: c.alternativeId, name: c.name, score: c.totalScore })),
        });

        // Restore weights
        node.weight = originalWeight;
        otherSiblings.forEach((sib, idx) => {
            sib.weight = siblings.filter(s => s.id !== criterionId)[idx]?.weight || 0;
        });
    }

    // Restore properly
    const node = findNode(tree, criterionId);
    node.weight = originalWeight;
    if (totalOtherOriginal > 0) {
        otherSiblings.forEach(sib => {
            const origRatio = sib.weight; // already at original
        });
    }

    return results;
}

/**
 * Tornado analysis: for each leaf criterion, compute the swing in total score
 * when weight goes from 0% to 100% (relative to siblings)
 */
export function tornadoAnalysis(tree, alternatives, scores) {
    const leaves = getLeafCriteria(tree);
    if (alternatives.length === 0) return [];

    // Take the top-ranked alternative
    const baseScores = computeScores(tree, alternatives, scores);
    const topAlt = baseScores.reduce((a, b) => a.totalScore >= b.totalScore ? a : b);

    return leaves.map(leaf => {
        // Save state
        const parent = findParent(tree, leaf.id);
        if (!parent) return { criterionId: leaf.id, name: leaf.name, swing: 0 };

        const savedWeights = parent.children.map(c => ({ id: c.id, weight: c.weight }));

        // Set to 0
        parent.children.forEach(c => {
            if (c.id === leaf.id) c.weight = 0;
            else {
                const others = parent.children.filter(x => x.id !== leaf.id);
                const totalOther = savedWeights.filter(w => w.id !== leaf.id).reduce((s, w) => s + w.weight, 0);
                if (totalOther > 0) c.weight = (savedWeights.find(w => w.id === c.id).weight / totalOther) * 100;
                else c.weight = 100 / others.length;
            }
        });
        const lowScores = computeScores(tree, alternatives, scores);
        const lowScore = lowScores.find(s => s.alternativeId === topAlt.alternativeId)?.totalScore || 0;

        // Set to 100
        parent.children.forEach(c => {
            if (c.id === leaf.id) c.weight = 100;
            else c.weight = 0;
        });
        const highScores = computeScores(tree, alternatives, scores);
        const highScore = highScores.find(s => s.alternativeId === topAlt.alternativeId)?.totalScore || 0;

        // Restore
        savedWeights.forEach(sw => {
            const node = findNode(tree, sw.id);
            if (node) node.weight = sw.weight;
        });

        return {
            criterionId: leaf.id,
            name: leaf.name,
            swing: Math.abs(highScore - lowScore),
            low: Math.min(lowScore, highScore),
            high: Math.max(lowScore, highScore),
            base: topAlt.totalScore,
        };
    }).sort((a, b) => b.swing - a.swing);
}

/**
 * Deep clone a criteria tree
 */
export function cloneTree(tree) {
    return JSON.parse(JSON.stringify(tree));
}
