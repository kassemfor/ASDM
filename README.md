# V.I.S.A — Visual Interactive Statistical Analysis

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Chart.js](https://img.shields.io/badge/Recharts-222222?style=for-the-badge&logo=recharts&logoColor=white)](https://recharts.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

**V.I.S.A** is a premium, web-based decision support system designed for **Multi-Criteria Decision Analysis (MCDA)**, **Decision Tree modeling**, and **Statistical Analysis**. Inspired by course materials for Applied Statistical Decision Making (ASDM), it provides a modern, interactive environment for evaluating complex decisions under uncertainty.

---

## 🚀 Key Modules

### 🎯 MCDA Studio
A structured 5-step workflow for evaluating alternatives against multiple criteria:
1. **Criteria Hierarchy**: Build complex criteria trees with interactive weight normalization.
2. **Alternative Management**: Define and color-code candidate solutions.
3. **Interactive Scoring**: Evaluate alternatives using a streamlined scoring matrix.
4. **Analytics Dashboard**: Rank alternatives with stacked bar charts and radar diagrams.
5. **Sensitivity Analysis**: Identify "critical" criteria using interactive Tornado diagrams and weight-sensitivity curves.

### 🌲 Decision Trees
Model sequential decisions and uncertain events:
- **EMV Rollback**: Automatic calculation of Expected Monetary Value.
- **Node Variety**: Support for Decision, Chance, and Terminal nodes.
- **Risk Profiling**: Visualize the probability distribution of outcomes for selected strategies.

### 📊 Statistics Workbench
Deep-dive into data strings or paired variables:
- **Descriptive Statistics**: N, Mean, Median, Std Dev, Range, Skewness, and Kurtosis.
- **Regression Analysis**: Paired X/Y regression with R², equation generation, and forecasting tools.
- **Distribution Analysis**: Normal curve fitting with probability density visualization.

### 📥 Enterprise Excel Integration
Seamless round-trip data handling across all modules:
- **One-Click Export**: Save models to `.xlsx` with preserved structure (Hierarchies, Scores, Data).
- **Intelligent Import**: Upload an Excel file, and V.I.S.A automatically detects the model type (MCDA, DT, or Stats) and reconstructs the workspace.

---

## 🎨 Design Philosophy
- **Modern Aesthetics**: A sleek "Glassmorphism" dark theme with a vibrant Cyan/Purple palette.
- **Interactive UX**: Smooth transitions, real-time chart updates, and micro-animations for an engaging experience.
- **Responsive Layout**: Designed to work fluidly across professional desktop environments.

---

## 🛠 Tech Stack
- **Frontend**: React 18
- **Build Tool**: Vite
- **Charts**: Recharts & D3-inspired custom components
- **Excel Engine**: SheetJS (XLSX)
- **Styling**: Modern CSS3 (Variables, Flexbox, Grid)

---

## 🏁 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v16.0 or higher)
- npm or yarn

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/kassemfor/ASDM.git
   cd ASDM
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 📂 Sample Models
V.I.S.A comes pre-loaded with several real-world scenarios from the ASDM curriculum:
- **Factory Site Selection**: A multi-criteria evaluation of global manufacturing locations.
- **Company Product Launch**: A decision tree model for high-stakes R&D investments.
- **Quarterly Sales Forecasting**: Statistical regression on historical performance data.

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.

*Inspired by ASDM course materials and the classic V.I.S.A software framework.*
