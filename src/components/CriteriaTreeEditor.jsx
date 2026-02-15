import React, { useState } from 'react';
import { addCriterion, removeCriterion, findNode, findParent, normalizeWeights } from '../engine/mcda';

const ICONS = { expand: '▶', collapse: '▼', add: '+', remove: '×', folder: '📁', leaf: '📊' };

function TreeNode({ node, tree, selectedId, onSelect, onUpdate, depth = 0 }) {
    const [expanded, setExpanded] = useState(true);
    const hasChildren = node.children && node.children.length > 0;
    const isSelected = selectedId === node.id;
    const isRoot = node.id === 'root';

    return (
        <div>
            <div
                className={`tree-node ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelect(node.id)}
                style={{ paddingLeft: `${depth * 16 + 8}px` }}
            >
                {hasChildren ? (
                    <span
                        className={`tree-toggle ${expanded ? 'expanded' : ''}`}
                        onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
                    >
                        ▶
                    </span>
                ) : (
                    <span style={{ width: 18, display: 'inline-block' }} />
                )}
                <span style={{ marginRight: 6, fontSize: '0.85rem' }}>
                    {hasChildren ? '📁' : '📊'}
                </span>
                <span className="tree-node-name">{node.name}</span>
                {!isRoot && (
                    <span className="tree-node-weight">{node.weight.toFixed(1)}%</span>
                )}
            </div>
            {hasChildren && expanded && (
                <div className="tree-children">
                    {node.children.map(child => (
                        <TreeNode
                            key={child.id}
                            node={child}
                            tree={tree}
                            selectedId={selectedId}
                            onSelect={onSelect}
                            onUpdate={onUpdate}
                            depth={depth + 1}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export default function CriteriaTreeEditor({ tree, onTreeChange }) {
    const [selectedId, setSelectedId] = useState(null);
    const [newName, setNewName] = useState('');
    const [editingWeight, setEditingWeight] = useState(null);

    const selectedNode = selectedId ? findNode(tree, selectedId) : null;
    const parentNode = selectedId && selectedId !== 'root' ? findParent(tree, selectedId) : null;
    const siblings = parentNode ? parentNode.children : [];

    function handleAdd() {
        const parentId = selectedId || 'root';
        const name = newName.trim() || `Criterion ${Math.floor(Math.random() * 100)}`;
        addCriterion(tree, parentId, name);
        setNewName('');
        onTreeChange({ ...tree });
    }

    function handleRemove() {
        if (!selectedId || selectedId === 'root') return;
        removeCriterion(tree, selectedId);
        setSelectedId(null);
        onTreeChange({ ...tree });
    }

    function handleRename(newNameVal) {
        if (!selectedNode) return;
        selectedNode.name = newNameVal;
        onTreeChange({ ...tree });
    }

    function handleWeightChange(nodeId, newWeight) {
        const node = findNode(tree, nodeId);
        if (!node) return;
        const parent = findParent(tree, nodeId);
        if (!parent) return;

        const otherSiblings = parent.children.filter(c => c.id !== nodeId);
        const remaining = 100 - newWeight;
        const totalOther = otherSiblings.reduce((s, c) => s + c.weight, 0);

        node.weight = newWeight;
        otherSiblings.forEach(sib => {
            if (totalOther > 0) {
                sib.weight = Math.round((sib.weight / totalOther) * remaining * 10) / 10;
            } else {
                sib.weight = Math.round((remaining / otherSiblings.length) * 10) / 10;
            }
        });

        // Fix rounding
        const totalAll = parent.children.reduce((s, c) => s + c.weight, 0);
        if (Math.abs(totalAll - 100) > 0.01 && otherSiblings.length > 0) {
            otherSiblings[0].weight += Math.round((100 - totalAll) * 10) / 10;
        }

        onTreeChange({ ...tree });
    }

    return (
        <div className="grid-sidebar" style={{ minHeight: 400 }}>
            {/* Tree View Panel */}
            <div className="glass-card">
                <div className="glass-card-header">
                    <span className="glass-card-title">
                        <span className="icon">🌳</span> Criteria Tree
                    </span>
                    <div className="flex-row">
                        <button className="btn btn-sm btn-primary" onClick={handleAdd}>+ Add</button>
                        {selectedId && selectedId !== 'root' && (
                            <button className="btn btn-sm btn-danger" onClick={handleRemove}>× Remove</button>
                        )}
                    </div>
                </div>

                <div className="flex-row" style={{ marginBottom: '0.75rem' }}>
                    <input
                        className="input input-sm"
                        placeholder="New criterion name..."
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                    />
                </div>

                <div className="tree-view">
                    <TreeNode
                        node={tree}
                        tree={tree}
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                        onUpdate={() => onTreeChange({ ...tree })}
                    />
                </div>

                {tree.children.length === 0 && (
                    <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                        <div className="empty-state-icon">🌱</div>
                        <div className="empty-state-title">Start Building Your Tree</div>
                        <div className="empty-state-text">Click "+ Add" to create your first criterion</div>
                    </div>
                )}
            </div>

            {/* Properties Panel */}
            <div className="glass-card">
                <div className="glass-card-header">
                    <span className="glass-card-title">
                        <span className="icon">⚙️</span> Properties
                    </span>
                </div>

                {selectedNode ? (
                    <div className="flex-col">
                        <div>
                            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                Name
                            </label>
                            <input
                                className="input"
                                value={selectedNode.name}
                                onChange={(e) => handleRename(e.target.value)}
                                style={{ marginTop: 4 }}
                            />
                        </div>

                        {selectedId !== 'root' && (
                            <div>
                                <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                    Weight ({selectedNode.weight.toFixed(1)}%)
                                </label>
                                <div className="slider-container" style={{ marginTop: 4 }}>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="0.5"
                                        value={selectedNode.weight}
                                        onChange={(e) => handleWeightChange(selectedId, parseFloat(e.target.value))}
                                    />
                                    <span className="slider-value">{selectedNode.weight.toFixed(1)}%</span>
                                </div>
                            </div>
                        )}

                        {siblings.length > 0 && selectedId !== 'root' && (
                            <div>
                                <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8, display: 'block' }}>
                                    Sibling Weights
                                </label>
                                {parentNode && parentNode.children.map(sib => (
                                    <div key={sib.id} className="flex-row" style={{ marginBottom: 6 }}>
                                        <span style={{ flex: 1, fontSize: '0.8rem', color: sib.id === selectedId ? 'var(--accent-cyan)' : 'var(--text-secondary)' }}>
                                            {sib.name}
                                        </span>
                                        <span className="badge badge-cyan" style={{ fontVariantNumeric: 'tabular-nums' }}>
                                            {sib.weight.toFixed(1)}%
                                        </span>
                                    </div>
                                ))}
                                <div className="flex-row" style={{ marginTop: 4, paddingTop: 6, borderTop: '1px solid var(--border-glass)' }}>
                                    <span style={{ flex: 1, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>Total</span>
                                    <span className="badge badge-emerald">
                                        {parentNode.children.reduce((s, c) => s + c.weight, 0).toFixed(1)}%
                                    </span>
                                </div>
                            </div>
                        )}

                        {selectedNode.children.length > 0 && (
                            <div>
                                <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4, display: 'block' }}>
                                    Sub-criteria ({selectedNode.children.length})
                                </label>
                                {selectedNode.children.map(ch => (
                                    <div key={ch.id} style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', padding: '2px 0' }}>
                                        • {ch.name} ({ch.weight.toFixed(1)}%)
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                        <div className="empty-state-icon">👆</div>
                        <div className="empty-state-title">Select a Criterion</div>
                        <div className="empty-state-text">Click on a node in the tree to view and edit its properties</div>
                    </div>
                )}
            </div>
        </div>
    );
}
