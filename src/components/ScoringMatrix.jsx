import React from 'react';
import { getLeafCriteria, getGlobalWeight } from '../engine/mcda';

export default function ScoringMatrix({ tree, alternatives, scores, onScoresChange }) {
    const leaves = getLeafCriteria(tree);

    function handleScoreChange(altId, critId, value) {
        const val = Math.max(0, Math.min(100, parseInt(value) || 0));
        const newScores = { ...scores };
        if (!newScores[altId]) newScores[altId] = {};
        newScores[altId] = { ...newScores[altId], [critId]: val };
        onScoresChange(newScores);
    }

    if (leaves.length === 0 || alternatives.length === 0) {
        return (
            <div className="glass-card">
                <div className="glass-card-header">
                    <span className="glass-card-title">
                        <span className="icon">📝</span> Scoring Matrix
                    </span>
                </div>
                <div className="empty-state">
                    <div className="empty-state-icon">📝</div>
                    <div className="empty-state-title">
                        {leaves.length === 0 ? 'Add Leaf Criteria First' : 'Add Alternatives First'}
                    </div>
                    <div className="empty-state-text">
                        {leaves.length === 0
                            ? 'Build your criteria tree with leaf-level criteria to start scoring'
                            : 'Add at least one alternative to begin evaluation'}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="glass-card" style={{ overflow: 'auto' }}>
            <div className="glass-card-header">
                <span className="glass-card-title">
                    <span className="icon">📝</span> Scoring Matrix
                </span>
                <span className="badge badge-amber">Scale: 0–100</span>
            </div>

            <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th style={{ minWidth: 160 }}>Criterion</th>
                            <th style={{ width: 70, textAlign: 'center' }}>Weight</th>
                            {alternatives.map(alt => (
                                <th key={alt.id} style={{ minWidth: 100, textAlign: 'center' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                                        <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: alt.color, display: 'inline-block' }} />
                                        {alt.name}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {leaves.map(leaf => {
                            const gw = getGlobalWeight(tree, leaf.id);
                            return (
                                <tr key={leaf.id}>
                                    <td>
                                        <span style={{ fontSize: '0.8rem' }}>{leaf.name}</span>
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        <span className="badge badge-cyan">{gw.toFixed(1)}%</span>
                                    </td>
                                    {alternatives.map(alt => (
                                        <td key={alt.id} style={{ textAlign: 'center' }}>
                                            <input
                                                type="number"
                                                className="score-input"
                                                min="0"
                                                max="100"
                                                value={(scores[alt.id] && scores[alt.id][leaf.id]) || 0}
                                                onChange={(e) => handleScoreChange(alt.id, leaf.id, e.target.value)}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
