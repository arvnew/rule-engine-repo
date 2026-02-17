/**
 * Storage Manager
 * Handles persistence of formulas and session data.
 */
const StorageManager = {
    KEYS: {
        FORMULAS: 'telemetry_biz_formulas',
        SESSION_DATA: 'telemetry_session_data',
        SESSION_METADATA: 'telemetry_session_meta'
    },

    // --- Formula Persistence (LocalStorage) ---

    getFormulas() {
        const json = localStorage.getItem(this.KEYS.FORMULAS);
        return json ? JSON.parse(json) : [];
    },

    saveFormula(formulaObj) {
        const formulas = this.getFormulas();
        // Check if exists by id or name? Let's use name as unique key for simplicity or generate ID
        if (!formulaObj.id) {
            formulaObj.id = Date.now().toString();
        }

        const index = formulas.findIndex(f => f.id === formulaObj.id);
        if (index >= 0) {
            formulas[index] = formulaObj;
        } else {
            formulas.push(formulaObj);
        }

        localStorage.setItem(this.KEYS.FORMULAS, JSON.stringify(formulas));
    },

    deleteFormula(id) {
        const formulas = this.getFormulas().filter(f => f.id !== id);
        localStorage.setItem(this.KEYS.FORMULAS, JSON.stringify(formulas));
    },

    // --- Session Data (SessionStorage) ---
    // Used to pass the aggregation result from Index -> Enrichment -> Dashboard

    saveSessionData(data, meta) {
        try {
            sessionStorage.setItem(this.KEYS.SESSION_DATA, JSON.stringify(data));
            if (meta) {
                sessionStorage.setItem(this.KEYS.SESSION_METADATA, JSON.stringify(meta));
            }
        } catch (e) {
            console.error("Session Storage quota exceeded likely:", e);
            alert("Data too large for session storage. Try fewer records.");
        }
    },

    getSessionData() {
        const json = sessionStorage.getItem(this.KEYS.SESSION_DATA);
        return json ? JSON.parse(json) : null;
    },

    getSessionMeta() {
        const json = sessionStorage.getItem(this.KEYS.SESSION_METADATA);
        return json ? JSON.parse(json) : {};
    },

    // --- Defaults ---
    initDefaults() {
        if (this.getFormulas().length > 0) return;

        const defaults = [
            // --- Financial ---
            { id: 'fin_1', name: 'Est_Revenue', formula: 'output_power * 0.15', unit: 'USD', description: 'Revenue at $0.15/kWh' },
            { id: 'fin_2', name: 'OpEx_Cost', formula: 'output_power * 0.05', unit: 'USD', description: 'Est. Operational cost' },
            { id: 'fin_3', name: 'Net_Profit', formula: '(output_power * 0.15) - (output_power * 0.05)', unit: 'USD', description: 'Revenue - OpEx' },

            // --- Environmental ---
            { id: 'env_1', name: 'CO2_Avoided', formula: 'output_power * 0.5', unit: 'kg', description: '0.5kg CO2 saved per kWh' },
            { id: 'env_2', name: 'Trees_Planted_Equiv', formula: '(output_power * 0.5) / 20', unit: 'Trees', description: 'Equivalent trees (20kg CO2/tree)' },

            // --- Technical / Performance ---
            { id: 'tech_1', name: 'Efficiency_Pct', formula: '(output_power / 150) * 100', unit: '%', description: 'Output vs Rated Capacity (150kW)' },
            { id: 'tech_2', name: 'Performance_Ratio', formula: 'irradiance > 0 ? output_power / (irradiance * 0.15) : 0', unit: 'Ratio', description: 'Yield vs Reference Yield' },
            { id: 'tech_3', name: 'Inverter_Health', formula: '100 - (temperature > 25 ? temperature - 25 : 0)', unit: '%', description: 'Health derating by heat > 25C' },
            { id: 'tech_4', name: 'String_Voltage', formula: 'output_power * 4.2', unit: 'V', description: 'Est. DC Voltage' },

            // --- Grid Operations ---
            { id: 'grid_1', name: 'Grid_Feed_In', formula: 'output_power * 0.8', unit: 'kWh', description: '80% Exported to Grid' },
            { id: 'grid_2', name: 'Self_Consumption', formula: 'output_power * 0.2', unit: 'kWh', description: '20% Consumed Locally' },
            { id: 'grid_3', name: 'Grid_Load_Stress', formula: 'output_power > 140 ? 1 : 0', unit: 'Flag', description: 'Flag if output nears capacity' },

            // --- Maintenance ---
            { id: 'maint_1', name: 'Maint_Urgency_Score', formula: '(temperature > 30 ? temperature - 30 : 0) * 2', unit: 'Score', description: 'Score based on high temp' },
            { id: 'maint_2', name: 'Est_Failure_Risk', formula: 'output_power < 50 && irradiance > 500 ? 80 : 5', unit: '%', description: 'High risk if output low despite sun' }
        ];

        localStorage.setItem(this.KEYS.FORMULAS, JSON.stringify(defaults));
        console.log("Initialized 12 business metrics.");
    }
};

window.StorageManager = StorageManager;
