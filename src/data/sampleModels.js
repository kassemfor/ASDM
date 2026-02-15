// Sample ASDM-themed decision models

export const ALTERNATIVE_COLORS = [
    '#06b6d4', '#a855f7', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6', '#ec4899', '#14b8a6'
];

/**
 * Sample 1: Site Selection MCDA (from ASDM MCDA module)
 */
export const siteSelectionModel = {
    name: 'Factory Site Selection',
    description: 'Multi-criteria evaluation of potential factory sites considering cost, transportation, workforce quality, and environmental impact — a classic MCDA problem from the ASDM course.',
    type: 'mcda',
    icon: '🏭',
    tags: ['MCDA', 'Site Selection', 'Weighted Scoring'],
    tree: {
        id: 'root', name: 'Best Factory Site', weight: 100, parentId: null,
        children: [
            {
                id: 'c_cost', name: 'Cost', weight: 30, parentId: 'root',
                children: [
                    { id: 'c_land', name: 'Land Cost', weight: 50, parentId: 'c_cost', children: [] },
                    { id: 'c_build', name: 'Building Cost', weight: 30, parentId: 'c_cost', children: [] },
                    { id: 'c_oper', name: 'Operating Cost', weight: 20, parentId: 'c_cost', children: [] },
                ],
            },
            {
                id: 'c_transport', name: 'Transportation', weight: 25, parentId: 'root',
                children: [
                    { id: 'c_road', name: 'Road Access', weight: 40, parentId: 'c_transport', children: [] },
                    { id: 'c_port', name: 'Port Proximity', weight: 35, parentId: 'c_transport', children: [] },
                    { id: 'c_rail', name: 'Rail Links', weight: 25, parentId: 'c_transport', children: [] },
                ],
            },
            {
                id: 'c_workforce', name: 'Workforce', weight: 25, parentId: 'root',
                children: [
                    { id: 'c_avail', name: 'Availability', weight: 45, parentId: 'c_workforce', children: [] },
                    { id: 'c_skill', name: 'Skill Level', weight: 55, parentId: 'c_workforce', children: [] },
                ],
            },
            {
                id: 'c_env', name: 'Environmental Impact', weight: 20, parentId: 'root',
                children: [
                    { id: 'c_emiss', name: 'Emissions Risk', weight: 50, parentId: 'c_env', children: [] },
                    { id: 'c_green', name: 'Green Space', weight: 50, parentId: 'c_env', children: [] },
                ],
            },
        ],
    },
    alternatives: [
        { id: 'alt_urban', name: 'Urban Site A', color: '#06b6d4' },
        { id: 'alt_suburban', name: 'Suburban Site B', color: '#a855f7' },
        { id: 'alt_rural', name: 'Rural Site C', color: '#10b981' },
        { id: 'alt_coastal', name: 'Coastal Site D', color: '#f59e0b' },
    ],
    scores: {
        alt_urban: { c_land: 30, c_build: 40, c_oper: 50, c_road: 90, c_port: 60, c_rail: 80, c_avail: 85, c_skill: 80, c_emiss: 35, c_green: 20 },
        alt_suburban: { c_land: 60, c_build: 65, c_oper: 55, c_road: 75, c_port: 45, c_rail: 55, c_avail: 70, c_skill: 65, c_emiss: 60, c_green: 70 },
        alt_rural: { c_land: 90, c_build: 80, c_oper: 70, c_road: 40, c_port: 20, c_rail: 30, c_avail: 50, c_skill: 45, c_emiss: 85, c_green: 95 },
        alt_coastal: { c_land: 50, c_build: 55, c_oper: 60, c_road: 65, c_port: 95, c_rail: 40, c_avail: 60, c_skill: 55, c_emiss: 50, c_green: 60 },
    },
};

/**
 * Sample 2: Product Launch Decision Tree
 */
export const productLaunchTree = {
    name: 'New Product Launch Decision',
    description: 'Decision tree analyzing whether to launch a new product given market uncertainty, with expected monetary value calculations — from the ASDM Decision Trees module.',
    type: 'decisionTree',
    icon: '🚀',
    tags: ['Decision Tree', 'EMV', 'Uncertainty'],
    tree: {
        id: 'dt_root', type: 'decision', label: 'Launch Decision', value: 0,
        children: [
            {
                id: 'dt_launch', type: 'chance', label: 'Launch Product', value: 0, probability: 1,
                children: [
                    {
                        id: 'dt_high', type: 'chance', label: 'High Demand', value: 0, probability: 0.3,
                        children: [
                            { id: 'dt_h_good', type: 'terminal', label: 'Strong Sales', value: 500000, probability: 0.6, children: [] },
                            { id: 'dt_h_mod', type: 'terminal', label: 'Moderate Sales', value: 250000, probability: 0.4, children: [] },
                        ],
                    },
                    {
                        id: 'dt_medium', type: 'chance', label: 'Medium Demand', value: 0, probability: 0.45,
                        children: [
                            { id: 'dt_m_good', type: 'terminal', label: 'Break Even', value: 50000, probability: 0.5, children: [] },
                            { id: 'dt_m_low', type: 'terminal', label: 'Small Loss', value: -30000, probability: 0.5, children: [] },
                        ],
                    },
                    {
                        id: 'dt_low', type: 'chance', label: 'Low Demand', value: 0, probability: 0.25,
                        children: [
                            { id: 'dt_l_loss', type: 'terminal', label: 'Major Loss', value: -200000, probability: 0.7, children: [] },
                            { id: 'dt_l_salvage', type: 'terminal', label: 'Salvage Value', value: -50000, probability: 0.3, children: [] },
                        ],
                    },
                ],
            },
            {
                id: 'dt_no_launch', type: 'terminal', label: 'Don\'t Launch', value: 0, probability: 1,
                children: [],
            },
        ],
    },
};

/**
 * Sample 3: Sales Forecasting Regression Data
 */
export const salesForecastData = {
    name: 'Quarterly Sales Forecasting',
    description: 'Simple linear regression to forecast future sales from historical quarterly data — from the ASDM Regression & Forecasting module.',
    type: 'statistics',
    icon: '📈',
    tags: ['Regression', 'Forecasting', 'Time Series'],
    xLabel: 'Quarter',
    yLabel: 'Revenue ($K)',
    xData: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    yData: [120, 135, 148, 160, 155, 172, 180, 195, 190, 210, 225, 235],
};

/**
 * Sample 4: Employee Performance MCDA
 */
export const employeeEvalModel = {
    name: 'Employee Performance Evaluation',
    description: 'Multi-criteria evaluation framework for employee performance review, weighting technical skills, teamwork, and leadership.',
    type: 'mcda',
    icon: '👥',
    tags: ['MCDA', 'HR', 'Performance'],
    tree: {
        id: 'root', name: 'Employee Performance', weight: 100, parentId: null,
        children: [
            {
                id: 'c_tech', name: 'Technical Skills', weight: 35, parentId: 'root',
                children: [
                    { id: 'c_code', name: 'Coding Quality', weight: 40, parentId: 'c_tech', children: [] },
                    { id: 'c_arch', name: 'System Design', weight: 35, parentId: 'c_tech', children: [] },
                    { id: 'c_debug', name: 'Problem Solving', weight: 25, parentId: 'c_tech', children: [] },
                ],
            },
            {
                id: 'c_team', name: 'Collaboration', weight: 30, parentId: 'root',
                children: [
                    { id: 'c_comm', name: 'Communication', weight: 50, parentId: 'c_team', children: [] },
                    { id: 'c_help', name: 'Helpfulness', weight: 50, parentId: 'c_team', children: [] },
                ],
            },
            {
                id: 'c_lead', name: 'Leadership', weight: 20, parentId: 'root',
                children: [
                    { id: 'c_init', name: 'Initiative', weight: 50, parentId: 'c_lead', children: [] },
                    { id: 'c_ment', name: 'Mentoring', weight: 50, parentId: 'c_lead', children: [] },
                ],
            },
            {
                id: 'c_deliv', name: 'Delivery', weight: 15, parentId: 'root',
                children: [
                    { id: 'c_time', name: 'Timeliness', weight: 50, parentId: 'c_deliv', children: [] },
                    { id: 'c_qual', name: 'Output Quality', weight: 50, parentId: 'c_deliv', children: [] },
                ],
            },
        ],
    },
    alternatives: [
        { id: 'alt_alice', name: 'Alice Chen', color: '#06b6d4' },
        { id: 'alt_bob', name: 'Bob Martinez', color: '#a855f7' },
        { id: 'alt_carol', name: 'Carol Singh', color: '#10b981' },
    ],
    scores: {
        alt_alice: { c_code: 90, c_arch: 85, c_debug: 88, c_comm: 75, c_help: 80, c_init: 70, c_ment: 65, c_time: 92, c_qual: 88 },
        alt_bob: { c_code: 70, c_arch: 65, c_debug: 72, c_comm: 90, c_help: 92, c_init: 85, c_ment: 80, c_time: 78, c_qual: 75 },
        alt_carol: { c_code: 82, c_arch: 78, c_debug: 85, c_comm: 85, c_help: 88, c_init: 90, c_ment: 92, c_time: 82, c_qual: 85 },
    },
};

export const sampleModels = [siteSelectionModel, productLaunchTree, salesForecastData, employeeEvalModel];
