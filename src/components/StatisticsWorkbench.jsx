import React, { useState, useMemo } from 'react';
import {
    descriptiveStats, linearRegression, histogram,
    normalCurve, confidenceInterval, parseData,
} from '../engine/statistics';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ScatterChart, Scatter, Line, LineChart,
    AreaChart, Area,
    ResponsiveContainer, ReferenceLine,
} from 'recharts';

const DEFAULT_DATA = '120\n135\n148\n160\n155\n172\n180\n195\n190\n210\n225\n235';
const DEFAULT_X = '1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12';
const DEFAULT_Y = '120, 135, 148, 160, 155, 172, 180, 195, 190, 210, 225, 235';

export default function StatisticsWorkbench({ initialXData, initialYData, xLabel: initXLabel, yLabel: initYLabel, onDataChange }) {
    const [subTab, setSubTab] = useState('descriptive');
    const [dataText, setDataText] = useState(initialYData ? initialYData.join('\n') : DEFAULT_DATA);
    const [xText, setXText] = useState(initialXData ? initialXData.join(', ') : DEFAULT_X);
    const [yText, setYText] = useState(initialYData ? initialYData.join(', ') : DEFAULT_Y);
    const [forecastX, setForecastX] = useState('');
    const [confLevel, setConfLevel] = useState(0.95);
    const [xLabel] = useState(initXLabel || 'X');
    const [yLabel] = useState(initYLabel || 'Y');

    // Parse data
    const singleData = useMemo(() => {
        return dataText.split(/[,\n\t\s]+/).map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
    }, [dataText]);

    const xData = useMemo(() => xText.split(/[,\n\t]+/).map(s => parseFloat(s.trim())).filter(n => !isNaN(n)), [xText]);
    const yData = useMemo(() => yText.split(/[,\n\t]+/).map(s => parseFloat(s.trim())).filter(n => !isNaN(n)), [yText]);

    // Notify parent of data changes for Excel export
    React.useEffect(() => {
        if (onDataChange && xData.length > 0 && yData.length > 0) {
            onDataChange(xData, yData, xLabel, yLabel);
        }
    }, [xData, yData, xLabel, yLabel]);

    const stats = useMemo(() => descriptiveStats(singleData), [singleData]);
    const histData = useMemo(() => histogram(singleData, Math.min(10, Math.max(5, Math.ceil(Math.sqrt(singleData.length))))), [singleData]);
    const regression = useMemo(() => linearRegression(xData, yData), [xData, yData]);
    const ci = useMemo(() => confidenceInterval(singleData, confLevel), [singleData, confLevel]);
    const normCurve = useMemo(() => stats ? normalCurve(stats.mean, stats.stdDev) : [], [stats]);

    const scatterData = useMemo(() => {
        if (!xData.length || !yData.length) return [];
        return xData.map((x, i) => ({ x, y: yData[i], predicted: regression ? regression.forecast(x) : 0 }));
    }, [xData, yData, regression]);

    const forecastValue = useMemo(() => {
        if (!regression || !forecastX) return null;
        return regression.forecast(parseFloat(forecastX));
    }, [regression, forecastX]);

    const tabItems = [
        { id: 'descriptive', label: '📊 Descriptive Stats', icon: '📊' },
        { id: 'regression', label: '📈 Regression', icon: '📈' },
        { id: 'distribution', label: '🔔 Distribution', icon: '🔔' },
    ];

    return (
        <div className="flex-col animate-in" style={{ gap: '1.25rem' }}>
            {/* Sub-tabs */}
            <div className="step-nav">
                {tabItems.map(t => (
                    <button
                        key={t.id}
                        className={`step-btn ${subTab === t.id ? 'active' : ''}`}
                        onClick={() => setSubTab(t.id)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Descriptive Statistics */}
            {subTab === 'descriptive' && (
                <div className="grid-sidebar">
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title"><span className="icon">📋</span> Data Input</span>
                            <span className="badge badge-cyan">{singleData.length} values</span>
                        </div>
                        <textarea
                            className="input"
                            rows={10}
                            value={dataText}
                            onChange={(e) => setDataText(e.target.value)}
                            placeholder="Enter values, one per line or comma-separated..."
                            style={{ fontVariantNumeric: 'tabular-nums', fontSize: '0.85rem' }}
                        />
                        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 6 }}>
                            Enter values separated by commas, spaces, or newlines
                        </p>
                    </div>

                    <div className="flex-col" style={{ gap: '1.25rem' }}>
                        {stats && (
                            <>
                                <div className="grid-3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                                    <div className="stat-card">
                                        <div className="stat-label">Mean</div>
                                        <div className="stat-value cyan">{stats.mean.toFixed(2)}</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-label">Median</div>
                                        <div className="stat-value purple">{stats.median.toFixed(2)}</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-label">Std Dev</div>
                                        <div className="stat-value amber">{stats.stdDev.toFixed(2)}</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-label">Range</div>
                                        <div className="stat-value emerald">{stats.range.toFixed(2)}</div>
                                    </div>
                                </div>

                                <div className="glass-card">
                                    <div className="glass-card-header">
                                        <span className="glass-card-title"><span className="icon">📊</span> Histogram</span>
                                    </div>
                                    <ResponsiveContainer width="100%" height={250}>
                                        <BarChart data={histData}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="label" tick={{ fontSize: 9 }} />
                                            <YAxis tick={{ fontSize: 10 }} />
                                            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: '0.8rem' }} />
                                            <Bar dataKey="count" fill="#06b6d4" opacity={0.8} radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>

                                <div className="glass-card">
                                    <div className="glass-card-header">
                                        <span className="glass-card-title"><span className="icon">📋</span> Full Statistics</span>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                                        {[
                                            ['N', stats.n], ['Sum', stats.sum.toFixed(2)], ['Mean', stats.mean.toFixed(4)],
                                            ['Median', stats.median.toFixed(4)], ['Mode', stats.mode !== null ? stats.mode : 'None'],
                                            ['Variance', stats.variance.toFixed(4)], ['Std Dev', stats.stdDev.toFixed(4)],
                                            ['Min', stats.min], ['Max', stats.max], ['Range', stats.range.toFixed(2)],
                                            ['Q1', stats.q1.toFixed(2)], ['Q3', stats.q3.toFixed(2)],
                                            ['IQR', stats.iqr.toFixed(2)], ['Skewness', stats.skewness.toFixed(4)],
                                        ].map(([label, value]) => (
                                            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0.5rem', fontSize: '0.8rem', borderBottom: '1px solid var(--border-glass)' }}>
                                                <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                                                <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{value}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {ci && (
                                    <div className="glass-card">
                                        <div className="glass-card-header">
                                            <span className="glass-card-title"><span className="icon">🎯</span> Confidence Interval</span>
                                        </div>
                                        <div className="flex-row" style={{ marginBottom: '0.5rem' }}>
                                            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Level:</label>
                                            {[0.90, 0.95, 0.99].map(l => (
                                                <button
                                                    key={l}
                                                    className={`btn btn-sm ${confLevel === l ? 'btn-primary' : 'btn-secondary'}`}
                                                    onClick={() => setConfLevel(l)}
                                                >
                                                    {(l * 100)}%
                                                </button>
                                            ))}
                                        </div>
                                        <div style={{ padding: '0.75rem', background: 'rgba(6, 182, 212, 0.08)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', textAlign: 'center' }}>
                                            <span style={{ color: 'var(--text-muted)' }}>{ci.lower.toFixed(2)}</span>
                                            <span style={{ margin: '0 0.5rem', color: 'var(--accent-cyan)' }}>≤ μ ≤</span>
                                            <span style={{ color: 'var(--text-muted)' }}>{ci.upper.toFixed(2)}</span>
                                            <span style={{ marginLeft: '0.75rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>(± {ci.marginOfError.toFixed(2)})</span>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Regression */}
            {subTab === 'regression' && (
                <div className="flex-col" style={{ gap: '1.25rem' }}>
                    <div className="grid-2">
                        <div className="glass-card">
                            <div className="glass-card-header">
                                <span className="glass-card-title"><span className="icon">📋</span> X Values ({xLabel})</span>
                            </div>
                            <textarea
                                className="input"
                                rows={4}
                                value={xText}
                                onChange={(e) => setXText(e.target.value)}
                                placeholder="e.g. 1, 2, 3, 4, 5..."
                            />
                        </div>
                        <div className="glass-card">
                            <div className="glass-card-header">
                                <span className="glass-card-title"><span className="icon">📋</span> Y Values ({yLabel})</span>
                            </div>
                            <textarea
                                className="input"
                                rows={4}
                                value={yText}
                                onChange={(e) => setYText(e.target.value)}
                                placeholder="e.g. 100, 120, 130..."
                            />
                        </div>
                    </div>

                    {regression && (
                        <>
                            <div className="grid-3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                                <div className="stat-card">
                                    <div className="stat-label">Equation</div>
                                    <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>{regression.equation}</div>
                                </div>
                                <div className="stat-card">
                                    <div className="stat-label">R²</div>
                                    <div className="stat-value purple">{regression.r2.toFixed(4)}</div>
                                </div>
                                <div className="stat-card">
                                    <div className="stat-label">Correlation (r)</div>
                                    <div className="stat-value emerald">{regression.r.toFixed(4)}</div>
                                </div>
                                <div className="stat-card">
                                    <div className="stat-label">Std Error</div>
                                    <div className="stat-value amber">{regression.se.toFixed(2)}</div>
                                </div>
                            </div>

                            <div className="glass-card">
                                <div className="glass-card-header">
                                    <span className="glass-card-title"><span className="icon">📈</span> Scatter Plot with Regression Line</span>
                                </div>
                                <ResponsiveContainer width="100%" height={350}>
                                    <ScatterChart margin={{ left: 20, right: 20, bottom: 20 }}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis
                                            dataKey="x" type="number" name={xLabel}
                                            label={{ value: xLabel, position: 'bottom', offset: 0, style: { fontSize: '0.75rem', fill: '#94a3b8' } }}
                                            tick={{ fontSize: 11 }}
                                        />
                                        <YAxis
                                            dataKey="y" type="number" name={yLabel}
                                            label={{ value: yLabel, angle: -90, position: 'insideLeft', style: { fontSize: '0.75rem', fill: '#94a3b8' } }}
                                            tick={{ fontSize: 11 }}
                                        />
                                        <Tooltip
                                            contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: '0.8rem' }}
                                            formatter={(val) => val.toFixed(2)}
                                        />
                                        <Scatter name="Data" data={scatterData} fill="#06b6d4" r={5} />
                                        <Scatter
                                            name="Regression"
                                            data={[
                                                { x: Math.min(...xData), y: regression.forecast(Math.min(...xData)) },
                                                { x: Math.max(...xData), y: regression.forecast(Math.max(...xData)) },
                                            ]}
                                            fill="none"
                                            line={{ stroke: '#a855f7', strokeWidth: 2 }}
                                            shape={() => null}
                                        />
                                    </ScatterChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Forecast */}
                            <div className="glass-card">
                                <div className="glass-card-header">
                                    <span className="glass-card-title"><span className="icon">🔮</span> Forecast</span>
                                </div>
                                <div className="flex-row">
                                    <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Predict {yLabel} for {xLabel} =</label>
                                    <input
                                        className="input input-sm"
                                        type="number"
                                        value={forecastX}
                                        onChange={(e) => setForecastX(e.target.value)}
                                        style={{ width: 100 }}
                                        placeholder="e.g. 15"
                                    />
                                    {forecastValue !== null && (
                                        <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                                            = {forecastValue.toFixed(2)}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Distribution */}
            {subTab === 'distribution' && stats && (
                <div className="flex-col" style={{ gap: '1.25rem' }}>
                    <div className="glass-card">
                        <div className="glass-card-header">
                            <span className="glass-card-title"><span className="icon">🔔</span> Normal Distribution Fit</span>
                        </div>
                        <div className="grid-3" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '1rem' }}>
                            <div className="stat-card">
                                <div className="stat-label">μ (Mean)</div>
                                <div className="stat-value cyan">{stats.mean.toFixed(2)}</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-label">σ (Std Dev)</div>
                                <div className="stat-value purple">{stats.stdDev.toFixed(2)}</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-label">Skewness</div>
                                <div className="stat-value amber">{stats.skewness.toFixed(3)}</div>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={normCurve} margin={{ left: 20, right: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="x" tick={{ fontSize: 10 }} />
                                <YAxis tick={{ fontSize: 10 }} />
                                <Tooltip
                                    contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: '0.8rem' }}
                                    formatter={(val) => val.toFixed(6)}
                                />
                                <Area type="monotone" dataKey="y" stroke="#a855f7" fill="#a855f7" fillOpacity={0.2} strokeWidth={2} />
                                <ReferenceLine x={Math.round(stats.mean * 100) / 100} stroke="#06b6d4" strokeDasharray="5 5" label={{ value: 'μ', style: { fill: '#06b6d4', fontSize: '0.8rem' } }} />
                            </AreaChart>
                        </ResponsiveContainer>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', textAlign: 'center' }}>
                            Normal distribution N(μ={stats.mean.toFixed(1)}, σ={stats.stdDev.toFixed(1)}) fitted to the data
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
