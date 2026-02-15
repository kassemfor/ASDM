import React, { useState } from 'react';
import { ALTERNATIVE_COLORS } from '../data/sampleModels';

export default function AlternativesManager({ alternatives, onAlternativesChange }) {
    const [newName, setNewName] = useState('');

    function addAlternative() {
        const name = newName.trim() || `Alternative ${alternatives.length + 1}`;
        const colorIdx = alternatives.length % ALTERNATIVE_COLORS.length;
        const newAlt = {
            id: 'alt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            name,
            color: ALTERNATIVE_COLORS[colorIdx],
        };
        onAlternativesChange([...alternatives, newAlt]);
        setNewName('');
    }

    function removeAlternative(id) {
        onAlternativesChange(alternatives.filter(a => a.id !== id));
    }

    function renameAlternative(id, newNameVal) {
        onAlternativesChange(alternatives.map(a => a.id === id ? { ...a, name: newNameVal } : a));
    }

    return (
        <div className="glass-card">
            <div className="glass-card-header">
                <span className="glass-card-title">
                    <span className="icon">🎯</span> Alternatives
                </span>
                <span className="badge badge-purple">{alternatives.length} options</span>
            </div>

            <div className="flex-row" style={{ marginBottom: '0.75rem' }}>
                <input
                    className="input input-sm"
                    placeholder="Add alternative..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addAlternative()}
                    style={{ flex: 1 }}
                />
                <button className="btn btn-sm btn-primary" onClick={addAlternative}>+ Add</button>
            </div>

            <div className="flex-col" style={{ gap: '0.4rem' }}>
                {alternatives.map((alt, idx) => (
                    <div key={alt.id} className="alt-card">
                        <div
                            className="alt-dot"
                            style={{ backgroundColor: alt.color }}
                        />
                        <input
                            className="input input-sm"
                            value={alt.name}
                            onChange={(e) => renameAlternative(alt.id, e.target.value)}
                            style={{ flex: 1, background: 'transparent', border: 'none', padding: '0.2rem' }}
                        />
                        <button
                            className="btn-icon"
                            style={{ width: 24, height: 24, fontSize: '0.8rem' }}
                            onClick={() => removeAlternative(alt.id)}
                            title="Remove"
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>

            {alternatives.length === 0 && (
                <div className="empty-state" style={{ padding: '1.5rem' }}>
                    <div className="empty-state-icon">🎯</div>
                    <div className="empty-state-text">Add alternatives to evaluate</div>
                </div>
            )}
        </div>
    );
}
