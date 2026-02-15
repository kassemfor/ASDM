import React, { useState, useCallback } from 'react';
import { createDefaultTree, cloneTree } from './engine/mcda';
import { cloneDT } from './engine/decisionTree';
import { sampleModels, siteSelectionModel } from './data/sampleModels';
import CriteriaTreeEditor from './components/CriteriaTreeEditor';
import AlternativesManager from './components/AlternativesManager';
import ScoringMatrix from './components/ScoringMatrix';
import ResultsDashboard from './components/ResultsDashboard';
import SensitivityAnalysis from './components/SensitivityAnalysis';
import DecisionTreeViewer from './components/DecisionTreeViewer';
import StatisticsWorkbench from './components/StatisticsWorkbench';
import ExcelToolbar from './components/ExcelToolbar';

const TABS = [
    { id: 'mcda', label: 'MCDA Studio', icon: '🎯' },
    { id: 'decision', label: 'Decision Trees', icon: '🌲' },
    { id: 'stats', label: 'Statistics Workbench', icon: '📊' },
    { id: 'samples', label: 'Sample Models', icon: '📂' },
];

const MCDA_STEPS = [
    { id: 'tree', label: 'Criteria Tree', num: 1 },
    { id: 'alternatives', label: 'Alternatives', num: 2 },
    { id: 'scoring', label: 'Scoring', num: 3 },
    { id: 'results', label: 'Results', num: 4 },
    { id: 'sensitivity', label: 'Sensitivity', num: 5 },
];

export default function App() {
    const [activeTab, setActiveTab] = useState('mcda');
    const [mcdaStep, setMcdaStep] = useState('tree');

    // MCDA State
    const [tree, setTree] = useState(() => createDefaultTree());
    const [alternatives, setAlternatives] = useState([]);
    const [scores, setScores] = useState({});

    // Decision Tree State
    const [dtreeData, setDtreeData] = useState(null);
    // Key to force re-mount of DecisionTreeViewer when data changes
    const [dtreeKey, setDtreeKey] = useState(0);

    // Statistics State
    const [statsInitData, setStatsInitData] = useState(null);
    // Key to force re-mount of StatisticsWorkbench when data changes
    const [statsKey, setStatsKey] = useState(0);

    function getStepStatus(stepId) {
        const steps = MCDA_STEPS.map(s => s.id);
        const currentIdx = steps.indexOf(mcdaStep);
        const stepIdx = steps.indexOf(stepId);
        if (stepIdx < currentIdx) return 'completed';
        if (stepIdx === currentIdx) return 'active';
        return 'upcoming';
    }

    function loadSample(model) {
        if (model.type === 'mcda') {
            setTree(cloneTree(model.tree));
            setAlternatives([...model.alternatives]);
            setScores(JSON.parse(JSON.stringify(model.scores)));
            setMcdaStep('tree');
            setActiveTab('mcda');
        } else if (model.type === 'decisionTree') {
            setDtreeData(cloneDT(model.tree));
            setDtreeKey(k => k + 1);
            setActiveTab('decision');
        } else if (model.type === 'statistics') {
            setStatsInitData({ xData: [...model.xData], yData: [...model.yData], xLabel: model.xLabel, yLabel: model.yLabel });
            setStatsKey(k => k + 1);
            setActiveTab('stats');
        }
    }

    // ─── Import handlers ─────────────────────────────────────────

    function handleExcelImport(result) {
        if (result.type === 'mcda') {
            setTree(result.tree);
            setAlternatives(result.alternatives);
            setScores(result.scores);
            setMcdaStep('tree');
            setActiveTab('mcda');
        } else if (result.type === 'decisionTree') {
            setDtreeData(result.dtree);
            setDtreeKey(k => k + 1);
            setActiveTab('decision');
        } else if (result.type === 'statistics') {
            setStatsInitData({ xData: result.xData, yData: result.yData, xLabel: result.xLabel, yLabel: result.yLabel });
            setStatsKey(k => k + 1);
            setActiveTab('stats');
        }
    }

    return (
        <>
            {/* Header */}
            <header className="app-header">
                <div className="header-inner">
                    <div className="app-logo">
                        <div className="logo-icon">V</div>
                        <div>
                            <div className="logo-text">V.I.S.A</div>
                            <div className="logo-subtitle">Visual Interactive Statistical Analysis</div>
                        </div>
                    </div>
                    <nav className="nav-tabs">
                        {TABS.map(tab => (
                            <button
                                key={tab.id}
                                className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                                onClick={() => setActiveTab(tab.id)}
                            >
                                <span style={{ marginRight: 6 }}>{tab.icon}</span>
                                {tab.label}
                            </button>
                        ))}
                    </nav>
                </div>
            </header>

            {/* Main Content */}
            <main className="app-content">
                {/* MCDA Studio */}
                {activeTab === 'mcda' && (
                    <div className="animate-in">
                        <div className="module-header">
                            <div className="module-header-row">
                                <div>
                                    <h1 className="module-title">🎯 MCDA Studio</h1>
                                    <p className="module-subtitle">Multi-Criteria Decision Analysis — define criteria, evaluate alternatives, analyze sensitivity</p>
                                </div>
                                <ExcelToolbar
                                    moduleType="mcda"
                                    tree={tree}
                                    alternatives={alternatives}
                                    scores={scores}
                                    onImport={handleExcelImport}
                                />
                            </div>
                        </div>

                        {/* Step Nav */}
                        <div className="step-nav">
                            {MCDA_STEPS.map(step => {
                                const status = getStepStatus(step.id);
                                return (
                                    <button
                                        key={step.id}
                                        className={`step-btn ${mcdaStep === step.id ? 'active' : ''} ${status === 'completed' ? 'completed' : ''}`}
                                        onClick={() => setMcdaStep(step.id)}
                                    >
                                        <span className="step-num">
                                            {status === 'completed' ? '✓' : step.num}
                                        </span>
                                        {step.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Step Content */}
                        {mcdaStep === 'tree' && (
                            <CriteriaTreeEditor tree={tree} onTreeChange={setTree} />
                        )}
                        {mcdaStep === 'alternatives' && (
                            <AlternativesManager alternatives={alternatives} onAlternativesChange={setAlternatives} />
                        )}
                        {mcdaStep === 'scoring' && (
                            <ScoringMatrix tree={tree} alternatives={alternatives} scores={scores} onScoresChange={setScores} />
                        )}
                        {mcdaStep === 'results' && (
                            <ResultsDashboard tree={tree} alternatives={alternatives} scores={scores} />
                        )}
                        {mcdaStep === 'sensitivity' && (
                            <SensitivityAnalysis tree={tree} alternatives={alternatives} scores={scores} />
                        )}
                    </div>
                )}

                {/* Decision Trees */}
                {activeTab === 'decision' && (
                    <div className="animate-in">
                        <div className="module-header">
                            <div className="module-header-row">
                                <div>
                                    <h1 className="module-title">🌲 Decision Trees</h1>
                                    <p className="module-subtitle">Build decision trees under uncertainty — calculate Expected Monetary Value & risk profiles</p>
                                </div>
                                <ExcelToolbar
                                    moduleType="decision"
                                    dtree={dtreeData}
                                    onImport={handleExcelImport}
                                />
                            </div>
                        </div>
                        <DecisionTreeViewer
                            key={`dt-${dtreeKey}`}
                            initialTree={dtreeData}
                            onTreeChange={setDtreeData}
                        />
                    </div>
                )}

                {/* Statistics Workbench */}
                {activeTab === 'stats' && (
                    <div className="animate-in">
                        <div className="module-header">
                            <div className="module-header-row">
                                <div>
                                    <h1 className="module-title">📊 Statistics Workbench</h1>
                                    <p className="module-subtitle">Descriptive statistics, regression analysis, probability distributions & forecasting</p>
                                </div>
                                <ExcelToolbar
                                    moduleType="stats"
                                    statsData={statsInitData}
                                    onImport={handleExcelImport}
                                />
                            </div>
                        </div>
                        <StatisticsWorkbench
                            key={`stats-${statsKey}`}
                            initialXData={statsInitData?.xData}
                            initialYData={statsInitData?.yData}
                            xLabel={statsInitData?.xLabel}
                            yLabel={statsInitData?.yLabel}
                            onDataChange={(xData, yData, xLabel, yLabel) => {
                                setStatsInitData({ xData, yData, xLabel, yLabel });
                            }}
                        />
                    </div>
                )}

                {/* Sample Models */}
                {activeTab === 'samples' && (
                    <div className="animate-in">
                        <div className="module-header">
                            <h1 className="module-title">📂 Sample Models</h1>
                            <p className="module-subtitle">Pre-built examples from ASDM course topics — click to load</p>
                        </div>
                        <div className="sample-grid">
                            {sampleModels.map((model, idx) => (
                                <div
                                    key={idx}
                                    className="sample-card"
                                    onClick={() => loadSample(model)}
                                >
                                    <div className="sample-card-icon">{model.icon}</div>
                                    <div className="sample-card-title">{model.name}</div>
                                    <div className="sample-card-desc">{model.description}</div>
                                    <div className="sample-card-tags">
                                        {model.tags.map(tag => (
                                            <span key={tag} className="badge badge-cyan">{tag}</span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>

            {/* Footer */}
            <footer style={{
                textAlign: 'center',
                padding: '1.5rem 2rem',
                fontSize: '0.7rem',
                color: 'var(--text-muted)',
                borderTop: '1px solid var(--border-glass)',
                position: 'relative',
                zIndex: 1,
            }}>
                V.I.S.A — Visual Interactive Statistical Analysis · Inspired by ASDM Course Materials · Built with React + Recharts
            </footer>
        </>
    );
}
