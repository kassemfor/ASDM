import React, { useState, useMemo } from 'react';
import {
    computeScores, getLeafCriteria, getGlobalWeight,
    findNode, findParent, tornadoAnalysis
} from '../engine/mcda';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
    BarChart, Bar, Cell,
    ResponsiveContainer, ReferenceLine,
} from 'recharts';

export default function SensitivityAnalysis({ tree, alternatives, scores }) {
    const [selectedCritId, setSelectedCritId] = useState(null);
    const leaves = useMemo(() => getLeafCriteria(tree), [tree]);
    const allCriteria = useMemo(() => {
        const all = [];
        function walk(node) {
            if (node.id !== 'root' && node.children.length > 0) all.push(node);
            node.children.forEach(walk);
        }
        walk(tree);
        // Also include leaves that have siblings
        leaves.forEach(l => {
            if (!all.find(a => a.id === l.id)) all.push(l);
        });
        return all;
    }, [tree, leaves]);

    // Weight sensitivity data for selected criterion
    const sensitivityData = useMemo(() => {
        if (!selectedCritId) return [];
        const node = findNode(tree, selectedCritId);
        const parent = findParent(tree, selectedCritId);
        if (!node || !parent) return [];

        const siblings = parent.children;
        const otherSiblings = siblings.filter(s => s.id !== selectedCritId);
        const originalWeights = siblings.map(s => ({ id: s.id, weight: s.weight }));

        const data = [];
        const steps = 20;

        for (let i = 0; i <= steps; i++) {
            const testWeight = (100 / steps) * i;
            const remaining = 100 - testWeight;
            const totalOtherOrig = originalWeights.filter(w => w.id !== selectedCritId).reduce((s, w) => s + w.weight, 0);

            // Set weights temporarily
            node.weight = testWeight;
            otherSiblings.forEach(sib => {
                const origW = originalWeights.find(w => w.id === sib.id)?.weight || 0;
                sib.weight = totalOtherOrig > 0 ? (origW / totalOtherOrig) * remaining : remaining / otherSiblings.length;
            });

            const computed = computeScores(tree, alternatives, scores);
            const entry = { weight: Math.round(testWeight) };
            computed.forEach(c => { entry[c.name] = Math.round(c.totalScore * 100) / 100; });
            data.push(entry);
        }

        // Restore original weights
        originalWeights.forEach(ow => {
            const n = findNode(tree, ow.id);
            if (n) n.weight = ow.weight;
        });

        return data;
    }, [selectedCritId, tree, alternatives, scores]);

    // Tornado data
    const tornadoData = useMemo(() => {
        if (alternatives.length === 0 || leaves.length === 0) return [];
        return tornadoAnalysis(tree, alternatives, scores).slice(0, 10);
    }, [tree, alternatives, scores, leaves]);

    const colors = ['#06b6d4', '#a855f7', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6', '#ec4899', '#14b8a6'];

    if (leaves.length === 0 || alternatives.length === 0) {
        return (
            <div className="glass-card">
                <div className="empty-state">
                    <div className="empty-state-icon">🔍</div>
                    <div className="empty-state-title">Setup Required</div>
                    <div className="empty-state-text">Add criteria, alternatives, and scores to run sensitivity analysis</div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-col animate-in" style={{ gap: '1.25rem' }}>
            {/* Tornado Diagram */}
            <div className="glass-card">
                <div className="glass-card-header">
                    <span className="glass-card-title"><span className="icon">🌪️</span> Tornado Diagram — Impact of Each Criterion</span>
                </div>
                {tornadoData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={Math.max(200, tornadoData.length * 35 + 60)}>
                        <BarChart
                            data={tornadoData}
                            layout="vertical"
                            margin={{ left: 120, right: 30, top: 10, bottom: 10 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" tick={{ fontSize: 11 }} />
                            <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                            <Tooltip
                                contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: '0.8rem' }}
                                formatter={(val) => val.toFixed(1)}
                            />
                            <Bar dataKey="swing" radius={[0, 4, 4, 0]}>
                                {tornadoData.map((entry, idx) => (
                                    <Cell key={idx} fill={colors[idx % colors.length]} opacity={0.8} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="empty-state" style={{ padding: '2rem' }}>
                        <div className="empty-state-text">Score alternatives to see impact analysis</div>
                    </div>
                )}
            </div>

            {/* Weight Sensitivity */}
            <div className="glass-card">
                <div className="glass-card-header">
                    <span className="glass-card-title"><span className="icon">📈</span> Weight Sensitivity — How Rankings Change</span>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: 6 }}>
                        Select criterion to analyze:
                    </label>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {allCriteria.map(c => (
                            <button
                                key={c.id}
                                className={`btn btn-sm ${selectedCritId === c.id ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setSelectedCritId(c.id)}
                            >
                                {c.name}
                            </button>
                        ))}
                    </div>
                </div>

                {selectedCritId && sensitivityData.length > 0 ? (
                    <div>
                        <ResponsiveContainer width="100%" height={350}>
                            <LineChart data={sensitivityData} margin={{ left: 10, right: 30, top: 10, bottom: 10 }}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis
                                    dataKey="weight"
                                    label={{ value: `${findNode(tree, selectedCritId)?.name || ''} Weight (%)`, position: 'bottom', offset: -5, style: { fontSize: '0.75rem', fill: '#94a3b8' } }}
                                    tick={{ fontSize: 11 }}
                                />
                                <YAxis
                                    label={{ value: 'Overall Score', angle: -90, position: 'insideLeft', style: { fontSize: '0.75rem', fill: '#94a3b8' } }}
                                    tick={{ fontSize: 11 }}
                                />
                                <Tooltip
                                    contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: '0.8rem' }}
                                />
                                <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
                                {/* Current weight line */}
                                <ReferenceLine
                                    x={Math.round(findNode(tree, selectedCritId)?.weight || 0)}
                                    stroke="rgba(255,255,255,0.3)"
                                    strokeDasharray="5 5"
                                    label={{ value: 'Current', position: 'top', style: { fontSize: '0.7rem', fill: '#94a3b8' } }}
                                />
                                {alternatives.map((alt, idx) => (
                                    <Line
                                        key={alt.id}
                                        type="monotone"
                                        dataKey={alt.name}
                                        stroke={alt.color}
                                        strokeWidth={2.5}
                                        dot={false}
                                        activeDot={{ r: 4, strokeWidth: 2 }}
                                    />
                                ))}
                            </LineChart>
                        </ResponsiveContainer>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', textAlign: 'center' }}>
                            The dashed line shows the current weight. Watch how alternative rankings change as the weight varies from 0% to 100%.
                        </p>
                    </div>
                ) : (
                    <div className="empty-state" style={{ padding: '2rem' }}>
                        <div className="empty-state-icon">👆</div>
                        <div className="empty-state-text">Select a criterion above to analyze weight sensitivity</div>
                    </div>
                )}
            </div>
        </div>
    );
}
