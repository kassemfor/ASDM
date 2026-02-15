import React, { useState, useMemo, useCallback } from 'react';
import {
    createDefaultDecisionTree, createNode, addBranch,
    findDTNode, removeDTNode, rollback, getRiskProfile, cloneDT, NODE_TYPES,
} from '../engine/decisionTree';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
    ResponsiveContainer,
} from 'recharts';

function DTNodeView({ node, tree, selectedId, onSelect, onUpdate, depth = 0 }) {
    const [expanded, setExpanded] = useState(true);
    const isSelected = selectedId === node.id;
    const hasChildren = node.children.length > 0;

    const typeStyle = {
        decision: { bg: 'rgba(6, 182, 212, 0.12)', border: 'var(--accent-cyan)', icon: '◼', label: 'Decision' },
        chance: { bg: 'rgba(245, 158, 11, 0.12)', border: 'var(--accent-amber)', icon: '●', label: 'Chance' },
        terminal: { bg: 'rgba(16, 185, 129, 0.12)', border: 'var(--accent-emerald)', icon: '▲', label: 'Terminal' },
    }[node.type];

    return (
        <div style={{ marginLeft: depth > 0 ? 20 : 0 }}>
            <div
                className={`tree-node ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelect(node.id)}
                style={{
                    borderLeft: `3px solid ${typeStyle.border}`,
                    background: isSelected ? typeStyle.bg : 'transparent',
                    marginBottom: 4,
                }}
            >
                {hasChildren && (
                    <span
                        className={`tree-toggle ${expanded ? 'expanded' : ''}`}
                        onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
                    >▶</span>
                )}
                {!hasChildren && <span style={{ width: 18, display: 'inline-block' }} />}
                <span style={{ color: typeStyle.border, fontSize: '0.9rem' }}>{typeStyle.icon}</span>
                <span className="tree-node-name" style={{ fontSize: '0.83rem' }}>{node.label || '(unnamed)'}</span>
                {node.type === NODE_TYPES.CHANCE && node.probability !== undefined && (
                    <span className="badge badge-amber" style={{ fontSize: '0.65rem' }}>
                        P={node.probability.toFixed(2)}
                    </span>
                )}
                {node.type === NODE_TYPES.TERMINAL && (
                    <span className="badge badge-emerald" style={{ fontSize: '0.65rem' }}>
                        ${node.value?.toLocaleString()}
                    </span>
                )}
                {(node.type === NODE_TYPES.DECISION || node.type === NODE_TYPES.CHANCE) && node.value !== undefined && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                        EMV: ${Math.round(node.value).toLocaleString()}
                    </span>
                )}
            </div>
            {hasChildren && expanded && (
                <div style={{ borderLeft: '1px solid var(--border-glass)', marginLeft: 14, paddingLeft: 6 }}>
                    {node.children.map(child => (
                        <DTNodeView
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

export default function DecisionTreeViewer({ initialTree, onTreeChange }) {
    const [dtree, setDtree] = useState(() => {
        const t = initialTree ? cloneDT(initialTree) : createDefaultDecisionTree();
        rollback(t);
        return t;
    });
    const [selectedId, setSelectedId] = useState(null);
    const [newLabel, setNewLabel] = useState('');
    const [newType, setNewType] = useState(NODE_TYPES.TERMINAL);

    const selectedNode = selectedId ? findDTNode(dtree, selectedId) : null;

    // Notify parent of tree changes for Excel export
    function updateTree(newTree) {
        setDtree(newTree);
        if (onTreeChange) onTreeChange(newTree);
    }

    const riskProfile = useMemo(() => {
        const rp = getRiskProfile(dtree);
        return rp.map(o => ({
            label: o.label,
            value: o.value,
            probability: Math.round(o.probability * 1000) / 10,
        }));
    }, [dtree]);

    function handleAddBranch() {
        if (!selectedId) return;
        const label = newLabel.trim() || `Branch ${Math.floor(Math.random() * 100)}`;
        addBranch(dtree, selectedId, label, newType);
        rollback(dtree);
        updateTree({ ...dtree });
        setNewLabel('');
    }

    function handleRemove() {
        if (!selectedId || selectedId === dtree.id) return;
        removeDTNode(dtree, selectedId);
        rollback(dtree);
        setSelectedId(null);
        updateTree({ ...dtree });
    }

    function handleNodeUpdate(field, value) {
        if (!selectedNode) return;
        if (field === 'label') selectedNode.label = value;
        if (field === 'value') selectedNode.value = parseFloat(value) || 0;
        if (field === 'probability') selectedNode.probability = Math.max(0, Math.min(1, parseFloat(value) || 0));
        rollback(dtree);
        updateTree({ ...dtree });
    }

    const colors = ['#06b6d4', '#a855f7', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6'];

    return (
        <div className="flex-col animate-in" style={{ gap: '1.25rem' }}>
            <div className="grid-sidebar">
                {/* Tree */}
                <div className="glass-card">
                    <div className="glass-card-header">
                        <span className="glass-card-title"><span className="icon">🌲</span> Decision Tree</span>
                        <div className="flex-row">
                            {selectedNode && selectedNode.type !== NODE_TYPES.TERMINAL && (
                                <button className="btn btn-sm btn-primary" onClick={handleAddBranch}>+ Branch</button>
                            )}
                            {selectedId && selectedId !== dtree.id && (
                                <button className="btn btn-sm btn-danger" onClick={handleRemove}>× Remove</button>
                            )}
                        </div>
                    </div>

                    {selectedNode && selectedNode.type !== NODE_TYPES.TERMINAL && (
                        <div className="flex-row" style={{ marginBottom: '0.75rem', gap: '0.5rem' }}>
                            <input
                                className="input input-sm"
                                placeholder="Branch label..."
                                value={newLabel}
                                onChange={(e) => setNewLabel(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddBranch()}
                                style={{ flex: 1 }}
                            />
                            <select
                                className="input input-sm"
                                value={newType}
                                onChange={(e) => setNewType(e.target.value)}
                                style={{ width: 100 }}
                            >
                                <option value={NODE_TYPES.TERMINAL}>Terminal</option>
                                <option value={NODE_TYPES.CHANCE}>Chance</option>
                                <option value={NODE_TYPES.DECISION}>Decision</option>
                            </select>
                        </div>
                    )}

                    <DTNodeView
                        node={dtree}
                        tree={dtree}
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                        onUpdate={() => setDtree({ ...dtree })}
                    />

                    {/* Legend */}
                    <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-glass)', display: 'flex', gap: '1rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        <span><span style={{ color: 'var(--accent-cyan)' }}>◼</span> Decision</span>
                        <span><span style={{ color: 'var(--accent-amber)' }}>●</span> Chance</span>
                        <span><span style={{ color: 'var(--accent-emerald)' }}>▲</span> Terminal</span>
                    </div>
                </div>

                {/* Properties */}
                <div className="flex-col" style={{ gap: '1.25rem' }}>
                    {/* Node Properties */}
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title"><span className="icon">⚙️</span> Node Properties</span>
                        </div>
                        {selectedNode ? (
                            <div className="flex-col">
                                <div>
                                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Label</label>
                                    <input className="input" value={selectedNode.label} onChange={(e) => handleNodeUpdate('label', e.target.value)} style={{ marginTop: 4 }} />
                                </div>
                                {selectedNode.type === NODE_TYPES.TERMINAL && (
                                    <div>
                                        <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Payoff Value ($)</label>
                                        <input className="input" type="number" value={selectedNode.value} onChange={(e) => handleNodeUpdate('value', e.target.value)} style={{ marginTop: 4 }} />
                                    </div>
                                )}
                                {selectedNode.type === NODE_TYPES.CHANCE && selectedNode.probability !== undefined && (
                                    <div>
                                        <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Probability (0-1)</label>
                                        <input className="input" type="number" step="0.05" min="0" max="1" value={selectedNode.probability} onChange={(e) => handleNodeUpdate('probability', e.target.value)} style={{ marginTop: 4 }} />
                                    </div>
                                )}
                                <div className="stat-card">
                                    <div className="stat-label">Expected Monetary Value</div>
                                    <div className="stat-value cyan">${Math.round(selectedNode.value || 0).toLocaleString()}</div>
                                </div>
                            </div>
                        ) : (
                            <div className="empty-state" style={{ padding: '1.5rem' }}>
                                <div className="empty-state-text">Select a node to edit properties</div>
                            </div>
                        )}
                    </div>

                    {/* Risk Profile */}
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title"><span className="icon">📊</span> Risk Profile</span>
                        </div>
                        {riskProfile.length > 0 ? (
                            <ResponsiveContainer width="100%" height={200}>
                                <BarChart data={riskProfile} margin={{ left: 10, right: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                                    <YAxis tick={{ fontSize: 10 }} />
                                    <Tooltip
                                        contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: '0.8rem' }}
                                        formatter={(val, name) => [name === 'probability' ? `${val}%` : `$${val.toLocaleString()}`, name]}
                                    />
                                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                        {riskProfile.map((entry, idx) => (
                                            <Cell key={idx} fill={entry.value >= 0 ? '#10b981' : '#f43f5e'} opacity={0.8} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="empty-state" style={{ padding: '1.5rem' }}>
                                <div className="empty-state-text">Add branches to see risk profile</div>
                            </div>
                        )}
                    </div>

                    {/* EMV Summary */}
                    <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.08), rgba(168, 85, 247, 0.08))', borderColor: 'rgba(6, 182, 212, 0.2)' }}>
                        <div className="stat-label">Decision EMV</div>
                        <div className="stat-value cyan">${Math.round(dtree.value || 0).toLocaleString()}</div>
                        {dtree.bestChildId && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                                Best: {findDTNode(dtree, dtree.bestChildId)?.label || 'N/A'}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
