/**
 * Formula Builder Controller
 * Handles naming, editing, validating, and saving business formulas.
 */
document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const nameInput = document.getElementById('metric-name');
    const formulaInput = document.getElementById('metric-formula');
    const unitInput = document.getElementById('metric-unit');
    const descInput = document.getElementById('metric-desc');
    const statusDiv = document.getElementById('formula-status');

    const savedList = document.getElementById('saved-list');
    const variableChips = document.getElementById('variable-chips');
    const testJsonInput = document.getElementById('test-row-json');
    const testResultDiv = document.getElementById('test-result');

    const btnNew = document.getElementById('btn-new-formula');
    const btnValidate = document.getElementById('btn-validate');
    const btnSave = document.getElementById('btn-save');
    const btnTest = document.getElementById('btn-test-run');
    const themeToggle = document.getElementById('theme-toggle');

    // --- State ---
    let currentId = null; // If editing existing
    let availableVariables = [];

    // --- Init ---
    const init = () => {
        loadSavedFormulas();
        detectSessionVariables();

        // Setup theme
        if (themeToggle) {
            themeToggle.addEventListener('click', () => window.UIRenderer.toggleTheme());
        }
    };

    // --- Methods ---

    const loadSavedFormulas = () => {
        const formulas = window.StorageManager.getFormulas();
        savedList.innerHTML = '';

        if (formulas.length === 0) {
            savedList.innerHTML = '<p class="text-secondary" style="font-size:0.9rem; padding: 0.5rem;">No formulas saved.</p>';
            return;
        }

        formulas.forEach(f => {
            const div = document.createElement('div');
            div.className = 'card';
            div.style.padding = '0.75rem';
            div.style.marginBottom = '0.75rem';
            div.style.cursor = 'pointer';

            const title = document.createElement('div');
            title.style.fontWeight = '600';
            title.textContent = f.name;

            const prev = document.createElement('div');
            prev.style.fontSize = '0.8rem';
            prev.style.color = 'var(--text-secondary)';
            prev.style.fontFamily = 'monospace';
            prev.textContent = f.formula.length > 30 ? f.formula.substring(0, 30) + '...' : f.formula;

            // Delete button
            const delBtn = document.createElement('button');
            delBtn.innerHTML = '×';
            delBtn.title = 'Delete';
            delBtn.style.float = 'right';
            delBtn.style.border = 'none';
            delBtn.style.background = 'none';
            delBtn.style.fontSize = '1.2rem';
            delBtn.style.cursor = 'pointer';
            delBtn.onclick = (e) => {
                e.stopPropagation();
                if (confirm('Delete this formula?')) {
                    window.StorageManager.deleteFormula(f.id);
                    loadSavedFormulas();
                }
            };

            div.appendChild(delBtn);
            div.appendChild(title);
            div.appendChild(prev);

            div.onclick = () => loadEditor(f);
            savedList.appendChild(div);
        });
    };

    const loadEditor = (f) => {
        currentId = f.id;
        nameInput.value = f.name;
        formulaInput.value = f.formula;
        unitInput.value = f.unit || '';
        descInput.value = f.description || '';
        statusDiv.textContent = '';

        // Update Test Row if possible
        const vars = window.FormulaEngine.extractVariables(f.formula);
        if (vars.length > 0) {
            updateTestJson(vars);
        }
    };

    const updateTestJson = (vars) => {
        let currentObj = {};
        try { currentObj = JSON.parse(testJsonInput.value); } catch (e) { }

        vars.forEach(v => {
            if (currentObj[v] === undefined) currentObj[v] = 10; // Default dummy value
        });
        testJsonInput.value = JSON.stringify(currentObj, null, 2);
    };

    const detectSessionVariables = () => {
        const meta = window.StorageManager.getSessionMeta();
        if (meta && meta.columns) {
            availableVariables = meta.columns.map(c => c.key);
            renderVariableChips(availableVariables);
        }
        // Also could parse the last session data row sample if available
        const data = window.StorageManager.getSessionData();
        if (data && data.length > 0) {
            const rowKeys = Object.keys(data[0]);
            // Merge unique
            availableVariables = [...new Set([...availableVariables, ...rowKeys])];
            renderVariableChips(availableVariables);
        }
    };

    const renderVariableChips = (vars) => {
        variableChips.innerHTML = '';
        if (vars.length === 0) {
            variableChips.innerHTML = '<span style="font-style: italic; color: var(--text-secondary);">No session data found. Run a report first to see fields.</span>';
            return;
        }

        vars.forEach(v => {
            const chip = document.createElement('span');
            chip.className = 'chip';
            chip.textContent = v;
            chip.onclick = () => {
                // Insert into textarea at cursor
                const start = formulaInput.selectionStart;
                const end = formulaInput.selectionEnd;
                const text = formulaInput.value;
                const before = text.substring(0, start);
                const after = text.substring(end, text.length);
                formulaInput.value = before + v + after;
                formulaInput.focus();
                // move cursor
                formulaInput.selectionStart = formulaInput.selectionEnd = start + v.length;
            };
            variableChips.appendChild(chip);
        });
    };

    // --- Actions ---

    btnNew.onclick = () => {
        currentId = null;
        nameInput.value = '';
        formulaInput.value = '';
        unitInput.value = '';
        descInput.value = '';
        statusDiv.textContent = '';
    };

    btnValidate.onclick = () => {
        const formula = formulaInput.value;
        // If we have known variables, validate against them, otherwise just syntax check
        // For builder, we relax "Missing user variables" check because connection happens later
        // We only check syntax here mainly.

        // Pass a dummy row with all extracted variables to pass validation
        const vars = window.FormulaEngine.extractVariables(formula);
        const dummyRow = vars.reduce((acc, v) => ({ ...acc, [v]: 1 }), {});

        try {
            window.FormulaEngine.evaluate(formula, dummyRow);
            statusDiv.textContent = "✓ Formula is syntactically valid";
            statusDiv.className = "status-msg success";
        } catch (e) {
            statusDiv.textContent = "✗ Error: " + e.message;
            statusDiv.className = "status-msg error";
        }
    };

    btnSave.onclick = () => {
        const name = nameInput.value.trim();
        const formula = formulaInput.value.trim();

        if (!name || !formula) {
            alert("Name and Formula are required.");
            return;
        }

        // Validate first
        try {
            const vars = window.FormulaEngine.extractVariables(formula);
            const dummyRow = vars.reduce((acc, v) => ({ ...acc, [v]: 1 }), {});
            window.FormulaEngine.evaluate(formula, dummyRow);
        } catch (e) {
            alert("Cannot save invalid formula: " + e.message);
            return;
        }

        const metric = {
            id: currentId || Date.now().toString(),
            name,
            formula,
            unit: unitInput.value.trim(),
            description: descInput.value.trim(),
            variables: window.FormulaEngine.extractVariables(formula)
        };

        window.StorageManager.saveFormula(metric);
        loadSavedFormulas();
        alert("Metric Saved!");
    };

    btnTest.onclick = () => {
        try {
            const row = JSON.parse(testJsonInput.value);
            const formula = formulaInput.value;
            const result = window.FormulaEngine.evaluate(formula, row);
            testResultDiv.textContent = "Result: " + result;
            testResultDiv.style.color = "var(--text-primary)";
        } catch (e) {
            testResultDiv.textContent = "Error: " + e.message;
            testResultDiv.style.color = "var(--danger-color)"; // Assuming danger color exists or fallback
        }
    };

    init();
});
