import React, { useRef, useState } from 'react';
import { exportToExcel, exportDecisionTree, exportStatistics, importFromExcel } from '../engine/excelIO';

/**
 * Toolbar for Excel export/import — works for all module types
 * 
 * Props:
 *   moduleType: 'mcda' | 'decision' | 'stats'
 *   tree, alternatives, scores  — for MCDA
 *   dtree                       — for Decision Tree
 *   statsData: { xData, yData, xLabel, yLabel }  — for Statistics
 *   onImport(result)            — callback with typed import result
 */
export default function ExcelToolbar({ moduleType = 'mcda', tree, alternatives, scores, dtree, statsData, onImport }) {
    const fileInputRef = useRef(null);
    const [status, setStatus] = useState(null);
    const [importing, setImporting] = useState(false);

    const moduleLabels = {
        mcda: 'MCDA Model',
        decision: 'Decision Tree',
        stats: 'Statistics Data',
    };

    function handleExport() {
        try {
            if (moduleType === 'mcda') {
                if (!alternatives || alternatives.length === 0) {
                    setStatus({ type: 'error', message: 'Add alternatives before exporting' });
                    setTimeout(() => setStatus(null), 3000);
                    return;
                }
                exportToExcel(tree, alternatives, scores);
                setStatus({ type: 'success', message: '✓ Exported MCDA_Model.xlsx' });
            } else if (moduleType === 'decision') {
                if (!dtree) {
                    setStatus({ type: 'error', message: 'Build a decision tree before exporting' });
                    setTimeout(() => setStatus(null), 3000);
                    return;
                }
                exportDecisionTree(dtree);
                setStatus({ type: 'success', message: '✓ Exported Decision_Tree.xlsx' });
            } else if (moduleType === 'stats') {
                if (!statsData || !statsData.xData || statsData.xData.length === 0) {
                    setStatus({ type: 'error', message: 'Enter data before exporting' });
                    setTimeout(() => setStatus(null), 3000);
                    return;
                }
                exportStatistics(statsData.xData, statsData.yData, statsData.xLabel, statsData.yLabel);
                setStatus({ type: 'success', message: '✓ Exported Statistics_Data.xlsx' });
            }
            setTimeout(() => setStatus(null), 4000);
        } catch (err) {
            setStatus({ type: 'error', message: 'Export failed: ' + err.message });
            setTimeout(() => setStatus(null), 4000);
        }
    }

    function handleImportClick() {
        fileInputRef.current?.click();
    }

    async function handleFileChange(e) {
        const file = e.target.files[0];
        if (!file) return;
        setImporting(true);
        setStatus({ type: 'info', message: 'Importing...' });

        try {
            const result = await importFromExcel(file);

            // Provide feedback based on detected type
            if (result.type === 'mcda') {
                setStatus({ type: 'success', message: `✓ Imported MCDA: ${result.alternatives.length} alternatives` });
            } else if (result.type === 'decisionTree') {
                setStatus({ type: 'success', message: '✓ Imported Decision Tree' });
            } else if (result.type === 'statistics') {
                setStatus({ type: 'success', message: `✓ Imported Statistics: ${result.xData.length} data points` });
            }

            onImport(result);
            setTimeout(() => setStatus(null), 5000);
        } catch (err) {
            setStatus({ type: 'error', message: 'Import failed: ' + err.message });
            setTimeout(() => setStatus(null), 5000);
        }

        setImporting(false);
        e.target.value = '';
    }

    return (
        <div className="excel-toolbar">
            <div className="excel-toolbar-buttons">
                <button
                    className="btn btn-sm btn-excel-export"
                    onClick={handleExport}
                    title={`Export ${moduleLabels[moduleType]} to Excel (.xlsx)`}
                >
                    <span className="excel-icon">📥</span> Export Excel
                </button>
                <button
                    className="btn btn-sm btn-excel-import"
                    onClick={handleImportClick}
                    disabled={importing}
                    title="Import from Excel (.xlsx)"
                >
                    <span className="excel-icon">📤</span> Import Excel
                </button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                />
            </div>
            {status && (
                <div className={`excel-status excel-status-${status.type}`}>
                    {status.message}
                </div>
            )}
        </div>
    );
}
