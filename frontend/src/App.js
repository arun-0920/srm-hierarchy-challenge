/**
 * SRM Hierarchy Visualization Dashboard
 * @author YOUR_NAME_HERE
 */

import React, { useState } from 'react';
import './App.css';

const API_ENDPOINT = 'http://localhost:3000/bfhl';

function HierarchyVisualizer() {
    const [inputText, setInputText] = useState('["A->B", "A->C", "B->D"]');
    const [processingResult, setProcessingResult] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState(null);

    const validateAndParseInput = () => {
        try {
            const parsed = JSON.parse(inputText);
            if (!Array.isArray(parsed)) {
                throw new Error('Input must be a JSON array');
            }
            return parsed;
        } catch (err) {
            throw new Error('Invalid JSON format. Expected array of strings like: ["A->B", "B->C"]');
        }
    };

    const submitData = async () => {
        setIsLoading(true);
        setErrorMessage(null);
        setProcessingResult(null);

        try {
            const parsedData = validateAndParseInput();
            
            const response = await fetch(API_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ data: parsedData })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();
            setProcessingResult(result);
        } catch (err) {
            setErrorMessage(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const renderTreeVisualization = (treeObj) => {
        if (!treeObj || Object.keys(treeObj).length === 0) {
            return <div className="empty-tree">No structure to display</div>;
        }

        const buildTreeHTML = (obj, level = 0) => {
            return Object.entries(obj).map(([nodeName, children]) => (
                <div key={nodeName} className={`tree-level level-${level}`}>
                    <div className="node-display">
                        <span className="node-icon">🌿</span>
                        <span className="node-name">{nodeName}</span>
                    </div>
                    {Object.keys(children).length > 0 && (
                        <div className="children-container">
                            {buildTreeHTML(children, level + 1)}
                        </div>
                    )}
                </div>
            ));
        };

        return <div className="tree-root">{buildTreeHTML(treeObj)}</div>;
    };

    const renderIdentitySection = () => {
        if (!processingResult) return null;
        
        return (
            <div className="identity-panel">
                <div className="identity-card">
                    <label>User Identifier</label>
                    <span>{processingResult.user_id}</span>
                </div>
                <div className="identity-card">
                    <label>Email Address</label>
                    <span>{processingResult.email_id}</span>
                </div>
                <div className="identity-card">
                    <label>Roll Number</label>
                    <span>{processingResult.college_roll_number}</span>
                </div>
            </div>
        );
    };

    const renderSummaryStats = () => {
        if (!processingResult?.summary) return null;
        
        const { total_trees, total_cycles, largest_tree_root } = processingResult.summary;
        
        return (
            <div className="statistics-grid">
                <div className="stat-card">
                    <div className="stat-number">{total_trees}</div>
                    <div className="stat-description">Valid Trees</div>
                </div>
                <div className="stat-card warning">
                    <div className="stat-number">{total_cycles}</div>
                    <div className="stat-description">Cycles Detected</div>
                </div>
                <div className="stat-card">
                    <div className="stat-number">{largest_tree_root || '—'}</div>
                    <div className="stat-description">Largest Tree Root</div>
                </div>
            </div>
        );
    };

    const renderInvalidEntries = () => {
        if (!processingResult?.invalid_entries?.length) return null;
        
        return (
            <div className="issue-section invalid">
                <h3>⚠️ Invalid Format ({processingResult.invalid_entries.length})</h3>
                <div className="issue-tags">
                    {processingResult.invalid_entries.map((entry, idx) => (
                        <span key={idx} className="issue-tag">{entry}</span>
                    ))}
                </div>
            </div>
        );
    };

    const renderDuplicateEdges = () => {
        if (!processingResult?.duplicate_edges?.length) return null;
        
        return (
            <div className="issue-section duplicate">
                <h3>🔄 Duplicate Relations ({processingResult.duplicate_edges.length})</h3>
                <div className="issue-tags">
                    {processingResult.duplicate_edges.map((edge, idx) => (
                        <span key={idx} className="issue-tag">{edge}</span>
                    ))}
                </div>
            </div>
        );
    };

    const renderHierarchies = () => {
        if (!processingResult?.hierarchies?.length) return null;
        
        return (
            <div className="hierarchies-container">
                <h3>🌳 Relationship Structures ({processingResult.hierarchies.length})</h3>
                {processingResult.hierarchies.map((hierarchy, index) => (
                    <div key={index} className="hierarchy-block">
                        <div className="hierarchy-header">
                            <span className="root-badge">Root: {hierarchy.root}</span>
                            {hierarchy.has_cycle ? (
                                <span className="cycle-indicator">⚠️ Cyclic Dependency</span>
                            ) : (
                                <span className="depth-indicator">📏 Depth: {hierarchy.depth}</span>
                            )}
                        </div>
                        {!hierarchy.has_cycle ? (
                            <div className="visualization-area">
                                {renderTreeVisualization(hierarchy.tree)}
                            </div>
                        ) : (
                            <div className="cycle-message-box">
                                🔄 Cycle detected - tree structure cannot be rendered
                            </div>
                        )}
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className="dashboard">
            <header className="dashboard-header">
                <h1>🏗️ Hierarchy Relationship Analyzer</h1>
                <p>Build and visualize parent-child relationships from node connections</p>
            </header>

            <div className="main-content">
                <div className="input-section">
                    <h2>📝 Input Data (JSON Array)</h2>
                    <textarea
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder='["A->B", "A->C", "B->D"]'
                        rows={6}
                        className="json-input"
                    />
                    <button 
                        onClick={submitData} 
                        disabled={isLoading}
                        className="process-button"
                    >
                        {isLoading ? '⏳ Processing...' : '🚀 Process & Analyze'}
                    </button>
                </div>

                {errorMessage && (
                    <div className="error-display">
                        <h3>❌ Processing Error</h3>
                        <p>{errorMessage}</p>
                    </div>
                )}

                {processingResult && (
                    <div className="results-area">
                        {renderIdentitySection()}
                        {renderSummaryStats()}
                        {renderInvalidEntries()}
                        {renderDuplicateEdges()}
                        {renderHierarchies()}
                    </div>
                )}
            </div>
        </div>
    );
}

export default HierarchyVisualizer;