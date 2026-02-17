/**
 * Business Dashboard Controller
 * Implements Phase 6 (View Layers) and Phase 7 (Executive Output)
 */
document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const kpiContainer = document.getElementById('kpi-container');
    const table = document.getElementById('dashboard-table');
    const btnToggle = document.getElementById('btn-toggle-view');
    const btnExport = document.getElementById('btn-export');
    const themeToggle = document.getElementById('theme-toggle');
    const dateStartInput = document.getElementById('date-start');
    const dateEndInput = document.getElementById('date-end');
    const btnResetFilters = document.getElementById('btn-reset-filters');

    // --- State ---
    const urlParams = new URLSearchParams(window.location.search);
    const currentView = urlParams.get('view') || 'exec';
    let fullData = []; // Always holds complete dataset
    let filteredData = []; // Holds currently visible data
    let isBusinessView = true; // Default to Business View

    // --- View Definitions ---
    const VIEWS = {
        'exec': {
            title: 'Executive Summary',
            kpis: ['fin_1', 'fin_3', 'env_1', 'env_2'],
            chartPrimary: { metric: 'fin_1', type: 'line', label: 'Revenue Trend' },
            chartSecondary: { metric: 'fin_3', type: 'bar', label: 'Net Profit' }
        },
        'tech': {
            title: 'Technical Performance',
            kpis: ['tech_1', 'tech_2', 'tech_3', 'tech_4'],
            chartPrimary: { metric: 'tech_1', type: 'line', label: 'Efficiency %' },
            chartSecondary: { metric: 'tech_3', type: 'line', label: 'Inverter Health' }
        },
        'grid': {
            title: 'Grid Operations',
            kpis: ['grid_1', 'grid_2', 'grid_3', 'tech_4'],
            chartPrimary: { metric: 'grid_1', type: 'bar', label: 'Grid Feed-In (kWh)' },
            chartSecondary: { metric: 'grid_2', type: 'bar', label: 'Self Consumption' }
        },
        'maint': {
            title: 'Predictive Maintenance',
            kpis: ['maint_1', 'maint_2', 'tech_3', 'tech_4'],
            chartPrimary: { metric: 'maint_1', type: 'line', label: 'Urgency Trend' },
            chartSecondary: { metric: 'maint_2', type: 'line', label: 'Failure Risk %' }
        },
        'sust': {
            title: 'Sustainability Tracker',
            kpis: ['env_1', 'env_2', 'fin_2', 'tech_1'],
            chartPrimary: { metric: 'env_1', type: 'bar', label: 'CO2 Avoided (kg)' },
            chartSecondary: { metric: 'env_2', type: 'bar', label: 'Trees Planted Equiv' }
        }
    };

    let mainChart, secondaryChart;

    // --- Init ---
    const init = () => {
        console.log(`Initializing View: ${currentView}`);

        // Update Title & Sidebar
        if (VIEWS[currentView]) {
            document.querySelector('header h2').innerText = VIEWS[currentView].title;
            // Highlight correct link
            const linkId = `nav-${currentView}`;
            const el = document.getElementById(linkId);
            if (el) el.classList.add('active');
        }

        // Init Charts
        mainChart = new window.SimpleChart('main-chart');
        secondaryChart = new window.SimpleChart('secondary-chart');

        loadData();

        // Theme Listener
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                window.UIRenderer.toggleTheme();
                setTimeout(() => renderCharts(filteredData), 100);
            });
        }

        // Date Filters
        const applyHandler = () => applyDateFilter();
        if (dateStartInput) dateStartInput.addEventListener('change', applyHandler);
        if (dateEndInput) dateEndInput.addEventListener('change', applyHandler);
        if (btnResetFilters) btnResetFilters.addEventListener('click', () => {
            initDateFilters(fullData);
            applyDateFilter();
        });
    };

    // --- Methods ---

    const loadData = () => {
        // Load Phase 5 Result from Storage
        const data = window.StorageManager.getSessionData(); // Rows
        const meta = window.StorageManager.getSessionMeta(); // Metadata

        if (!data || data.length === 0) {
            renderEmptyState();
            return;
        }

        fullData = data;
        filteredData = data; // Init filtered

        // Identify Business Columns (Phase 5)
        let businessMetrics = [];
        if (meta && meta.appliedFormulas) {
            businessMetrics = meta.appliedFormulas;
        } else {
            // Fallback: Identify keys that are NOT in the original core set
            // We assume custom metrics are numeric and not standard keys, but simple fallback is safest
            businessMetrics = window.StorageManager.getFormulas().map(f => f.name);
        }

        initDateFilters(data);
        renderKPICards(filteredData);
        renderCharts(filteredData);
        renderTable(filteredData, businessMetrics);
    };

    const initDateFilters = (data) => {
        if (!data || data.length === 0) return;
        // Assume 'timestamp' key exists or use first column if date-like?
        // Telemetry schema uses 'timestamp'.
        const timestamps = data.map(r => new Date(r.timestamp).getTime()).filter(t => !isNaN(t));
        if (timestamps.length === 0) return;

        const min = Math.min(...timestamps);
        const max = Math.max(...timestamps);

        // Set inputs (datetime-local format: YYYY-MM-DDTHH:MM)
        const toLocalISO = (ts) => {
            const d = new Date(ts);
            d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
            return d.toISOString().slice(0, 16);
        };

        if (dateStartInput) dateStartInput.value = toLocalISO(min);
        if (dateEndInput) dateEndInput.value = toLocalISO(max);
    };

    const applyDateFilter = () => {
        if (!dateStartInput || !dateEndInput) return;
        const start = new Date(dateStartInput.value).getTime();
        const end = new Date(dateEndInput.value).getTime();

        filteredData = fullData.filter(row => {
            const ts = new Date(row.timestamp).getTime();
            return ts >= start && ts <= end;
        });

        const meta = window.StorageManager.getSessionMeta();
        const businessMetrics = (meta && meta.appliedFormulas) ? meta.appliedFormulas : window.StorageManager.getFormulas().map(f => f.name);

        renderKPICards(filteredData);
        renderCharts(filteredData);
        renderTable(filteredData, businessMetrics);
    };

    const renderEmptyState = () => {
        kpiContainer.innerHTML = '<div class="alert alert-warning">No data available. Please generate and enrich data first.</div>';
        table.innerHTML = '<tbody><tr><td>No Data</td></tr></tbody>';
    };

    // --- Rendering ---

    const renderKPICards = (data) => {
        kpiContainer.innerHTML = '';
        const viewConfig = VIEWS[currentView];
        if (!viewConfig) return;

        const defs = window.StorageManager.getFormulas();

        viewConfig.kpis.forEach(kpiId => {
            const def = defs.find(d => d.id === kpiId);
            if (!def) return;

            const values = data.map(row => Number(row[def.name])).filter(v => !isNaN(v));
            if (values.length === 0) return;

            // Simple Aggregation
            let aggValue = 0;
            // Unit-based heuristic: Prices/Mass/Energy = Sum, Ratios/Counts = Avg
            if (['USD', 'kg', 'kWh', 'Trees'].includes(def.unit)) {
                aggValue = values.reduce((a, b) => a + b, 0);
            } else {
                aggValue = values.reduce((a, b) => a + b, 0) / values.length;
            }

            // Formatting
            let displayVal = '0.00';
            if (typeof aggValue === 'number' && !isNaN(aggValue)) {
                displayVal = aggValue.toFixed(2);
                if (aggValue > 1000) displayVal = (aggValue / 1000).toFixed(1) + 'k';
            }

            createCard(def.name.replace(/_/g, ' '), displayVal, def.unit);
        });
    };

    const renderCharts = (data) => {
        if (!data || data.length === 0) return;
        const viewConfig = VIEWS[currentView];
        if (!viewConfig) return;

        const prim = viewConfig.chartPrimary;
        const sec = viewConfig.chartSecondary;
        const defs = window.StorageManager.getFormulas();

        const getSeries = (metricId) => {
            const def = defs.find(d => d.id === metricId);
            if (!def) return { label: metricId, data: [] };
            return {
                label: def.name,
                data: data.map(row => {
                    const val = Number(row[def.name]);
                    return isNaN(val) ? 0 : val;
                })
            };
        };

        const labels = data.map((_, i) => `T${i}`);

        // Primary
        const s1 = getSeries(prim.metric);
        mainChart.render({
            type: prim.type,
            labels: labels,
            datasets: [{ label: s1.label, data: s1.data, color: '#3b82f6' }]
        });

        // Secondary
        const s2 = getSeries(sec.metric);
        secondaryChart.render({
            type: sec.type,
            labels: labels,
            datasets: [{ label: s2.label, data: s2.data, color: '#10b981' }]
        });
    };

    // Phase 6: Render Table (View Toggle)
    const renderTable = (data, businessMetrics = []) => {
        const thead = table.querySelector('thead');
        const tbody = table.querySelector('tbody');

        thead.innerHTML = '';
        tbody.innerHTML = '';

        if (data.length === 0) return;

        // Phase 6 Logic: Technical vs Business View
        let showCols = Object.keys(data[0]);
        if (isBusinessView && businessMetrics.length > 0) {
            // Business View: Show ONLY Business Metrics + Dimensions (non-numeric usually)
            // Hide specific technical aggregation columns (like _sum, _avg, _min, _max) UNLESS they are explicitly business metrics?
            // Architecture rule: "Hide: value_avg, value_sum... Show only: Business KPIs, Key identifiers"

            showCols = showCols.filter(key => {
                // Always show Dimensions (non-numbers)
                if (typeof data[0][key] !== 'number') return true;

                // Show Business Columns (Phase 5)
                if (businessMetrics.includes(key)) return true;

                // Hide others (Raw Aggregations)
                return false;
            });
        }

        // Headers
        const headerRow = document.createElement('tr');
        showCols.forEach(col => {
            const th = document.createElement('th');
            th.textContent = formatLabel(col);
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);

        // Body
        const displayRows = data.slice(0, 100);

        displayRows.forEach(row => {
            const tr = document.createElement('tr');
            showCols.forEach(col => {
                const td = document.createElement('td');
                const val = row[col];

                // Highlight Business Metrics
                if (businessMetrics.includes(col)) {
                    td.style.fontWeight = '600';
                    td.style.color = 'var(--primary-color)';
                }

                td.textContent = typeof val === 'number' ? (Number.isInteger(val) ? val : val.toFixed(2)) : val;
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });
    };

    const formatLabel = (str) => {
        return str.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    const createCard = (title, value, unit) => {
        const card = document.createElement('div');
        card.className = 'card kpi-card';
        card.innerHTML = `
            <div class="kpi-title">${title}</div>
            <div class="kpi-value">${value} <span class="kpi-unit">${unit}</span></div>
        `;
        kpiContainer.appendChild(card);
    };

    // --- Actions ---

    btnToggle.onclick = () => {
        isBusinessView = !isBusinessView;
        btnToggle.textContent = isBusinessView ? "Technical View" : "Business View";
        renderTable(filteredData);
    };

    btnExport.onclick = () => {
        if (!filteredData || filteredData.length === 0) return;
        const headers = Object.keys(filteredData[0]);
        const csvContent = [
            headers.join(','),
            ...filteredData.map(row => headers.map(header => row[header]).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "business_report_phase7.csv");
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    init();
});
