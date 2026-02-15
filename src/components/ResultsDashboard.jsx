import React, { useMemo } from 'react';
import { computeScores, getLeafCriteria, getGlobalWeight } from '../engine/mcda';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ResponsiveContainer,
} from 'recharts';

export default function ResultsDashboard({ tree, alternatives, scores }) {
    const results = useMemo(
        () => computeScores(tree, alternatives, scores),
        [tree, alternatives, scores]
    );

    const leaves = useMemo(() => getLeafCriteria(tree), [tree]);
    const ranked = useMemo(() => [...results].sort((a, b) => b.totalScore - a.totalScore), [results]);

    // Bar chart data
    const barData = useMemo(() => {
        return results.map(r => {
            const entry = { name: r.name };
            leaves.forEach(leaf => {
                entry[leaf.name] = Math.round((r.criteriaScores[leaf.id] || 0) * 100) / 100;
            });
            entry.total = r.totalScore;
            return entry;
        });
    }, [results, leaves]);

    // Radar chart data
    const radarData = useMemo(() => {
        return leaves.map(leaf => {
            const entry = { criterion: leaf.name.length > 12 ? leaf.name.substring(0, 12) + '…' : leaf.name };
            alternatives.forEach(alt => {
                entry[alt.name] = (scores[alt.id] && scores[alt.id][leaf.id]) || 0;
            });
            return entry;
        });
    }, [leaves, alternatives, scores]);

    const colors = ['#06b6d4', '#a855f7', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6', '#ec4899', '#14b8a6'];

    if (results.length === 0 || leaves.length === 0) {
        return (
            <div className="glass-card">
                <div className="empty-state">
                    <div className="empty-state-icon">📊</div>
                    <div className="empty-state-title">No Results Yet</div>
                    <div className="empty-state-text">Add criteria and alternatives, then score them to see results</div>
                </div>
            </div>
        );
    }

    const winner = ranked[0];
    const maxScore = Math.max(...ranked.map(r => r.totalScore));

    return (
        <div className="flex-col animate-in" style={{ gap: '1.25rem' }}>
            {/* Winner Card */}
            <div className="glass-card" style={{ background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.08), rgba(168, 85, 247, 0.08))', borderColor: 'rgba(6, 182, 212, 0.2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ fontSize: '2.5rem' }}>🏆</div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'var(--text-muted)', fontWeight: 600 }}>
                            Recommended Alternative
                        </div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.5px' }}>
                            {winner.name}
                        </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--accent-cyan)', fontVariantNumeric: 'tabular-nums' }}>
                            {winner.totalScore.toFixed(1)}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>WEIGHTED SCORE</div>
                    </div>
                </div>
            </div>

            {/* Rankings */}
            <div className="glass-card">
                <div className="glass-card-header">
                    <span className="glass-card-title"><span className="icon">📋</span> Rankings</span>
                </div>
                <div className="flex-col" style={{ gap: '0.5rem' }}>
                    {ranked.map((r, idx) => {
                        const alt = alternatives.find(a => a.id === r.alternativeId);
                        const pct = maxScore > 0 ? (r.totalScore / maxScore) * 100 : 0;
                        return (
                            <div key={r.alternativeId} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <span style={{
                                    width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '0.75rem', fontWeight: 700,
                                    background: idx === 0 ? 'var(--gradient-primary)' : 'var(--bg-glass)',
                                    border: idx === 0 ? 'none' : '1px solid var(--border-glass)',
                                    color: idx === 0 ? 'white' : 'var(--text-muted)',
                                }}>
                                    {idx + 1}
                                </span>
                                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: alt?.color || '#888' }} />
                                <span style={{ flex: '0 0 120px', fontSize: '0.85rem', fontWeight: 500 }}>{r.name}</span>
                                <div style={{ flex: 1, height: 8, background: 'rgba(255,255,255,0.06)', borderRadius: 4, overflow: 'hidden' }}>
                                    <div style={{
                                        width: `${pct}%`, height: '100%', borderRadius: 4,
                                        background: alt?.color || 'var(--accent-cyan)',
                                        transition: 'width 0.5s ease-out',
                                    }} />
                                </div>
                                <span style={{ minWidth: 55, textAlign: 'right', fontSize: '0.85rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: 'var(--accent-cyan)' }}>
                                    {r.totalScore.toFixed(1)}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Charts */}
            <div className="grid-2">
                {/* Stacked Bar */}
                <div className="glass-card">
                    <div className="glass-card-header">
                        <span className="glass-card-title"><span className="icon">📊</span> Score Breakdown</span>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={barData} layout="vertical" margin={{ left: 80, right: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" domain={[0, 100]} />
                            <YAxis type="category" dataKey="name" width={70} tick={{ fontSize: 11 }} />
                            <Tooltip
                                contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: '0.8rem' }}
                                itemStyle={{ color: '#e2e8f0' }}
                            />
                            {leaves.map((leaf, idx) => (
                                <Bar
                                    key={leaf.id}
                                    dataKey={leaf.name}
                                    stackId="a"
                                    fill={colors[idx % colors.length]}
                                    opacity={0.8}
                                />
                            ))}
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Radar */}
                <div className="glass-card">
                    <div className="glass-card-header">
                        <span className="glass-card-title"><span className="icon">🕸️</span> Performance Profile</span>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <RadarChart data={radarData}>
                            <PolarGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <PolarAngleAxis dataKey="criterion" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
                            {alternatives.map((alt, idx) => (
                                <Radar
                                    key={alt.id}
                                    name={alt.name}
                                    dataKey={alt.name}
                                    stroke={alt.color}
                                    fill={alt.color}
                                    fillOpacity={0.15}
                                    strokeWidth={2}
                                />
                            ))}
                            <Tooltip
                                contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: '0.8rem' }}
                            />
                            <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
                        </RadarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
