/**
 * Enrichment Controller
 * Load data, apply formulas, view result.
 */
document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const btnLoadSession = document.getElementById('btn-load-session');
    const dataStatus = document.getElementById('data-status');
    const formulaList = document.getElementById('formula-list');
    const btnApply = document.getElementById('btn-apply');
    const btnGoDashboard = document.getElementById('btn-go-dashboard');
    const themeToggle = document.getElementById('theme-toggle');

    // --- State ---
    let originalData = [];
    let enrichedData = [];
    let formulas = [];

    // --- Init ---
    const init = () => {
        loadFormulas();
        // Auto-load if coming from main app
        if (sessionStorage.getItem('AUTO_LOAD_ENRICH') === 'true') {
            loadSessionData();
            sessionStorage.removeItem('AUTO_LOAD_ENRICH');
        }

        if (themeToggle) {
            themeToggle.addEventListener('click', () => window.UIRenderer.toggleTheme());
        }
    };

    // --- Methods ---

    const loadFormulas = () => {
        formulas = window.StorageManager.getFormulas();
        formulaList.innerHTML = '';

        if (formulas.length === 0) {
            formulaList.innerHTML = '<p style="color:var(--text-secondary); padding:0.5rem;">No formulas found. <a href="formula-builder.html">Create one</a>.</p>';
            return;
        }

        formulas.forEach(f => {
            const div = document.createElement('div');
            div.className = 'checkbox-item';
            div.style.padding = '0.5rem';
            div.style.borderBottom = '1px solid var(--border-color)';

            const label = document.createElement('label');
            label.style.display = 'flex';
            label.style.alignItems = 'center';
            label.style.width = '100%';
            label.style.cursor = 'pointer';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = f.id;
            checkbox.style.marginRight = '0.75rem';

            const details = document.createElement('div');
            details.innerHTML = `<strong>${f.name}</strong><br><small style="color:var(--text-secondary);">${f.formula}</small>`;

            label.appendChild(checkbox);
            label.appendChild(details);
            div.appendChild(label);
            formulaList.appendChild(div);
        });
    };

    const loadSessionData = () => {
        const data = window.StorageManager.getSessionData();
        if (!data || data.length === 0) {
            dataStatus.textContent = "No data found in session. Please generate a report in Telemetry Data page first.";
            originalData = [];
            return;
        }

        originalData = data;
        enrichedData = [...data]; // Start with clone
        dataStatus.textContent = `Loaded ${data.length} rows.`;
        btnApply.disabled = false;

        renderPreview(enrichedData);
    };

    const renderPreview = (data) => {
        const table = document.getElementById('preview-table');
        const thead = table.querySelector('thead');
        const tbody = table.querySelector('tbody');

        thead.innerHTML = '';
        tbody.innerHTML = '';

        if (data.length === 0) return;

        // Headers
        const headers = Object.keys(data[0]);
        const tr = document.createElement('tr');
        headers.forEach(h => {
            const th = document.createElement('th');
            th.textContent = h;
            tr.appendChild(th);
        });
        thead.appendChild(tr);

        // Body (Limit to 50 rows for preview performance)
        const previewRows = data.slice(0, 50);
        previewRows.forEach(row => {
            const tr = document.createElement('tr');
            headers.forEach(h => {
                const td = document.createElement('td');
                const val = row[h];
                // Format numbers
                td.textContent = typeof val === 'number' ? (Number.isInteger(val) ? val : val.toFixed(2)) : val;
                if (typeof val === 'number' && val < 0) td.style.color = 'red';
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });
    };

    // --- Actions ---

    btnLoadSession.onclick = loadSessionData;

    btnApply.onclick = () => {
        // Get selected formulas
        const checkboxes = formulaList.querySelectorAll('input:checked');
        const selectedIds = Array.from(checkboxes).map(cb => cb.value);

        if (selectedIds.length === 0) {
            alert("No formulas selected.");
            return;
        }

        const selectedFormulas = formulas.filter(f => selectedIds.includes(f.id));

        // Recalculate
        const newData = originalData.map(row => {
            const newRow = { ...row };
            selectedFormulas.forEach(f => {
                try {
                    newRow[f.name] = window.FormulaEngine.evaluate(f.formula, row);
                } catch (e) {
                    newRow[f.name] = "ERR"; // Or null?
                }
            });
            return newRow;
        });

        enrichedData = newData;
        renderPreview(enrichedData);
        btnGoDashboard.disabled = false;

        // Save back to session so Dashboard can pick it up
        // We'll use a new key or overwrite? 
        // Let's overwrite SESSION_DATA but maybe keep a flag?
        // Actually Dashboard should read SESSION_DATA.
        window.StorageManager.saveSessionData(enrichedData, {
            source: 'Enrichment',
            timestamp: new Date().toISOString(),
            appliedFormulas: selectedFormulas.map(f => f.name)
        });
    };

    btnGoDashboard.onclick = () => {
        window.location.href = 'business-dashboard.html';
    };

    init();
});
