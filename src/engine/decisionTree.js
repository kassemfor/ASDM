// Decision Tree Engine — Decision Trees Under Uncertainty

/**
 * Node types
 */
export const NODE_TYPES = {
    DECISION: 'decision',
    CHANCE: 'chance',
    TERMINAL: 'terminal',
};

/**
 * Create a new decision tree node
 */
export function createNode(type, label = '', value = 0) {
    return {
        id: 'dt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        type,
        label,
        value, // terminal payoff or computed EMV
        probability: type === NODE_TYPES.CHANCE ? 0.5 : undefined,
        children: [],
    };
}

/**
 * Create a default decision tree example
 */
export function createDefaultDecisionTree() {
    const root = createNode(NODE_TYPES.DECISION, 'Decision');
    root.id = 'dt_root';
    return root;
}

/**
 * Add a branch to a decision or chance node
 */
export function addBranch(tree, parentId, branchLabel, type = NODE_TYPES.TERMINAL) {
    const parent = findDTNode(tree, parentId);
    if (!parent || parent.type === NODE_TYPES.TERMINAL) return null;

    const child = createNode(type, branchLabel);
    if (parent.type === NODE_TYPES.CHANCE) {
        // Normalize probabilities
        child.probability = 1 / (parent.children.length + 1);
        parent.children.forEach(c => {
            c.probability = (1 - child.probability) / parent.children.length;
        });
    }
    parent.children.push(child);
    return child;
}

/**
 * Find a node in the decision tree
 */
export function findDTNode(tree, nodeId) {
    if (tree.id === nodeId) return tree;
    for (const child of tree.children) {
        const found = findDTNode(child, nodeId);
        if (found) return found;
    }
    return null;
}

/**
 * Rollback: compute EMV for all nodes
 */
export function rollback(tree) {
    function compute(node) {
        if (node.type === NODE_TYPES.TERMINAL) {
            return node.value;
        }

        if (node.children.length === 0) {
            node.value = 0;
            return 0;
        }

        // Recursively compute children
        node.children.forEach(child => compute(child));

        if (node.type === NODE_TYPES.DECISION) {
            // Choose the branch with the highest EMV
            const best = node.children.reduce((a, b) =>
                (a.value || 0) >= (b.value || 0) ? a : b
            );
            node.value = best.value;
            node.bestChildId = best.id;
        } else if (node.type === NODE_TYPES.CHANCE) {
            // Expected value = sum of (probability × value)
            node.value = node.children.reduce((sum, child) => {
                return sum + (child.probability || 0) * (child.value || 0);
            }, 0);
        }

        return node.value;
    }

    compute(tree);
    return tree;
}

/**
 * Get risk profile: distribution of possible outcomes for a decision path
 */
export function getRiskProfile(tree) {
    const outcomes = [];

    function traverse(node, prob = 1) {
        if (node.type === NODE_TYPES.TERMINAL) {
            outcomes.push({ value: node.value, probability: prob, label: node.label });
            return;
        }

        if (node.type === NODE_TYPES.DECISION) {
            // Follow the best path
            const bestChild = node.children.find(c => c.id === node.bestChildId) || node.children[0];
            if (bestChild) traverse(bestChild, prob);
        } else if (node.type === NODE_TYPES.CHANCE) {
            node.children.forEach(child => {
                traverse(child, prob * (child.probability || 0));
            });
        }
    }

    if (tree.children.length > 0) {
        traverse(tree);
    }

    return outcomes.sort((a, b) => a.value - b.value);
}

/**
 * Remove a node from the tree
 */
export function removeDTNode(tree, nodeId) {
    if (nodeId === tree.id) return false;

    function removeFromParent(parent) {
        const idx = parent.children.findIndex(c => c.id === nodeId);
        if (idx !== -1) {
            parent.children.splice(idx, 1);
            return true;
        }
        for (const child of parent.children) {
            if (removeFromParent(child)) return true;
        }
        return false;
    }

    return removeFromParent(tree);
}

/**
 * Deep clone a decision tree
 */
export function cloneDT(tree) {
    return JSON.parse(JSON.stringify(tree));
}
