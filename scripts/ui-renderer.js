/**
 * UI Renderer Module
 * Handles DOM manipulation and rendering.
 */

const UIRenderer = {
    /**
     * Renders checkbox controls for a given list of items.
     * @param {string} containerId - ID of the container element
     * @param {Array} items - List of items to render
     * @param {boolean} isAggregation - Special handling for aggregation options
     */
    renderCheckboxGroup(containerId, items, isAggregation = false) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';

        items.forEach(item => {
            const wrapper = document.createElement('label');
            wrapper.className = 'checkbox-item';

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = item;
            checkbox.name = containerId; // Group by name for easier selection if needed

            // Auto-select first item for convenience, or specific defaults
            if (isAggregation && ['avg', 'sum'].includes(item)) {
                checkbox.checked = true;
            }

            const span = document.createElement('span');
            span.textContent = this.formatLabel(item);

            wrapper.appendChild(checkbox);
            wrapper.appendChild(span);
            container.appendChild(wrapper);
        });
    },

    /**
     * Renders the results table.
     * @param {Object} data - { columns: [], rows: [] }
     */
    renderTable(data) {
        const table = document.getElementById('results-table');
        const thead = table.querySelector('thead');
        const tbody = table.querySelector('tbody');

        // Clear existing
        thead.innerHTML = '';
        tbody.innerHTML = '';

        if (!data.columns || data.columns.length === 0) return;

        // Render Headers
        const headerRow = document.createElement('tr');
        data.columns.forEach(col => {
            const th = document.createElement('th');
            th.textContent = col.title;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);

        // Render Rows
        data.rows.forEach(rowData => {
            const row = document.createElement('tr');
            data.columns.forEach(col => {
                const td = document.createElement('td');
                const val = rowData[col.key] ?? '-'; // Handle missing values
                td.textContent = val;
                row.appendChild(td);
            });
            tbody.appendChild(row);
        });

        // Update meta info
        const meta = document.getElementById('result-meta');
        meta.textContent = `${data.rows.length} rows generated`;

        // Show results container
        document.getElementById('results-container').classList.remove('hidden');
        document.getElementById('empty-state').classList.add('hidden');
    },

    formatLabel(text) {
        // Simple title case for display
        return text.charAt(0).toUpperCase() + text.slice(1);
    },

    showConfigPanel() {
        document.getElementById('config-controls').style.display = 'block';
    },

    updateFileInfo(name, size) {
        const info = document.getElementById('file-info');
        info.textContent = `Loaded: ${name} (${(size / 1024).toFixed(2)} KB)`;
        info.classList.remove('hidden');
    },

    toggleTheme() {
        const body = document.body;
        const isDark = body.getAttribute('data-theme') === 'dark';
        const newTheme = isDark ? 'light' : 'dark';
        body.setAttribute('data-theme', newTheme);

        // Toggle icons
        document.querySelector('.icon-sun').style.display = isDark ? 'block' : 'none';
        document.querySelector('.icon-moon').style.display = isDark ? 'none' : 'block';
    }
};

window.UIRenderer = UIRenderer;
