/**
 * App Controller
 * Orchestrates the interaction between DataProcessor, PivotEngine, and UIRenderer.
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const deviceTypeSelect = document.getElementById('device-type-select');
    const deviceSelect = document.getElementById('device-select');
    const datasourceSelect = document.getElementById('datasource-select');
    const recordCountSelect = document.getElementById('record-count');
    const loadDataBtn = document.getElementById('load-data-btn');
    const loadDemoBtn = document.getElementById('load-demo-btn');

    const generateBtn = document.getElementById('generate-btn'); // For the pivot generation
    const themeToggle = document.getElementById('theme-toggle');

    // --- State ---
    let currentData = [];

    // --- Initialization ---
    const init = () => {
        // Ensure Defaults
        window.StorageManager.initDefaults();

        // Populate Device Types
        const types = window.MockGenerator.getDeviceTypes();
        populateSelect(deviceTypeSelect, types);
    };

    const populateSelect = (selectElement, items) => {
        // Clear existing options except the first one
        while (selectElement.options.length > 1) {
            selectElement.remove(1);
        }
        items.forEach(item => {
            const option = document.createElement('option');
            option.value = item;
            option.textContent = item;
            selectElement.appendChild(option);
        });
    };

    // --- Event Listeners ---

    // 1. Device Type Change
    deviceTypeSelect.addEventListener('change', () => {
        const selectedType = deviceTypeSelect.value;

        // Reset subsequent dropdowns
        deviceSelect.innerHTML = '<option value="">Select Device...</option>';
        deviceSelect.disabled = true;
        datasourceSelect.innerHTML = '<option value="">Select Source...</option>';
        datasourceSelect.disabled = true;
        loadDataBtn.disabled = true;

        if (selectedType) {
            const devices = window.MockGenerator.getDevices(selectedType);
            populateSelect(deviceSelect, devices);
            deviceSelect.disabled = false;
        }
    });

    // 2. Device Change
    deviceSelect.addEventListener('change', () => {
        const selectedDevice = deviceSelect.value;
        const selectedType = deviceTypeSelect.value;

        // Reset subsequent dropdowns
        datasourceSelect.innerHTML = '<option value="">Select Source...</option>';
        datasourceSelect.disabled = true;
        loadDataBtn.disabled = true;

        if (selectedDevice && selectedType) {
            const sources = window.MockGenerator.getDataSources(selectedType); // Sources depend on Type, technically
            populateSelect(datasourceSelect, sources);
            datasourceSelect.disabled = false;
        }
    });

    // 3. Data Source Change
    datasourceSelect.addEventListener('change', () => {
        loadDataBtn.disabled = !datasourceSelect.value;
    });

    // 4. Load Generated Data
    loadDataBtn.addEventListener('click', () => {
        const type = deviceTypeSelect.value;
        const device = deviceSelect.value;
        const source = datasourceSelect.value;
        const count = parseInt(recordCountSelect.value, 10);

        if (!type || !device || !source) return;

        loadDataBtn.textContent = "Generating...";
        loadDataBtn.disabled = true;

        // Use setTimeout to allow UI to update (render "Generating...") before heavy lifting
        setTimeout(() => {
            try {
                const data = window.MockGenerator.generateData(type, device, source, count);

                // Process Data
                window.DataProcessor.setData(data);
                currentData = data;

                window.UIRenderer.updateFileInfo(`Generated: ${type} - ${source}`, `${count} records`);

                const schema = window.DataProcessor.detectSchema();

                // Populate Config Panel
                window.UIRenderer.renderCheckboxGroup('group-by-container', schema.dimensions);
                window.UIRenderer.renderCheckboxGroup('fields-container', schema.fields);

                // Static Aggregations list for now
                const aggregations = ['avg', 'sum', 'min', 'max', 'count'];
                window.UIRenderer.renderCheckboxGroup('aggregations-container', aggregations, true);


                // Show Configuration Controls
                const configControls = document.getElementById('config-controls');
                if (configControls) configControls.style.display = 'block';

            } catch (error) {
                console.error(error);
                alert("Error generating data: " + error.message);
            } finally {
                loadDataBtn.textContent = "Load Generated Data";
                loadDataBtn.disabled = false;
            }
        }, 10);
    });

    // 5. Load Demo Template
    if (loadDemoBtn) {
        loadDemoBtn.addEventListener('click', async () => {
            loadDemoBtn.disabled = true;
            loadDemoBtn.textContent = "Loading...";
            try {
                await window.TemplateManager.loadSolarDemo();
                window.location.href = 'business-dashboard.html';
            } catch (e) {
                alert("Error loading demo: " + e.message);
                loadDemoBtn.disabled = false;
                loadDemoBtn.textContent = "Load Solar Demo";
            }
        });
    }

    // Generate Pivot Report (Existing Logic)
    generateBtn.addEventListener('click', () => {
        if (!currentData.length) return;

        const getCheckedValues = (containerId) => {
            return Array.from(document.querySelectorAll(`#${containerId} input:checked`))
                .map(cb => cb.value);
        };

        const config = {
            groupBy: getCheckedValues('group-by-container'),
            fields: getCheckedValues('fields-container'),
            aggregations: getCheckedValues('aggregations-container')
        };

        if (config.groupBy.length === 0 && config.fields.length === 0) {
            alert("Please select at least one Group By dimension or Metric.");
            return;
        }

        const result = window.PivotEngine.buildGenericPivot(currentData, config);
        window.UIRenderer.renderTable(result);

        // Enable Business Analysis
        const btnAnalyze = document.getElementById('btn-analyze-biz');
        if (btnAnalyze) btnAnalyze.disabled = false;
    });

    // Theme Toggle
    themeToggle.addEventListener('click', () => {
        window.UIRenderer.toggleTheme();
    });

    // --- Business Engine Integration ---
    const btnAnalyzeBiz = document.getElementById('btn-analyze-biz');

    if (btnAnalyzeBiz) {
        btnAnalyzeBiz.addEventListener('click', () => {
            // Get current displayed table data? 
            // Better to get the Pivot Result directly.
            // But Pivot Result is local variable in generate loop.
            // Let's store it or re-generate.
            // Or access UIRenderer's last data? 
            // PivotEngine returns { columns, rows }.

            // Re-generating is cheap enough:
            const getCheckedValues = (containerId) => {
                return Array.from(document.querySelectorAll(`#${containerId} input:checked`)).map(cb => cb.value);
            };
            const config = {
                groupBy: getCheckedValues('group-by-container'),
                fields: getCheckedValues('fields-container'),
                aggregations: getCheckedValues('aggregations-container')
            };

            const result = window.PivotEngine.buildGenericPivot(currentData, config);

            // Flatten the structure for simpler formula processing:
            // The row object already has { dim1: val, field_agg: val } which is perfect.

            window.StorageManager.saveSessionData(result.rows, {
                columns: result.columns,
                source: 'TelemetryApp',
                timestamp: new Date().toISOString()
            });

            // Set flag to auto-load
            sessionStorage.setItem('AUTO_LOAD_ENRICH', 'true');
            window.location.href = 'enrichment.html';
        });
    }

    // Initialize
    init();
});
