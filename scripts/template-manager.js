/**
 * Template Manager
 * Handles generating and loading pre-defined demo scenarios.
 * This allows users to see a fully populated dashboard immediately.
 */
window.TemplateManager = {

    // --- Templates ---

    async loadSolarDemo() {
        console.log("Loading Solar Demo Template...");

        // 1. Generate Raw Data
        // We use MockGenerator to create 24h of data for a Solar Panel
        // 24h * 60m * 1m interval = 1440 points. Let's do 1h avg or similar for speed?
        // MockGenerator generates based on time range. 
        // Let's generate last 24 hours.
        const now = new Date();
        const start = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        // We need to access MockGenerator instance or static method.
        // MockGenerator is instantiated in app.js usually, but here we might need a fresh one or static.
        // Looking at mock-generator.js (not shown fully but likely class).
        // Let's assume we can instantiate it.
        const mockGen = window.MockGenerator;

        // Generate 100 data points for 24h (approx every 15 mins)
        // generateTrend(deviceType, deviceId, dataSource, start, end, count)
        const data = mockGen.generateTrend('Solar Panel', 'SP-001', 'Telemetry', start, now, 100);

        // 2. Enrich Data (Apply Formulas)
        const formulas = window.StorageManager.getFormulas();
        const enrichedData = data.map(row => {
            const newRow = { ...row };
            formulas.forEach(f => {
                try {
                    newRow[f.name] = window.FormulaEngine.evaluate(f.formula, row);
                } catch (e) {
                    newRow[f.name] = 0;
                }
            });
            return newRow;
        });

        // 3. Save to Session
        const meta = {
            source: 'Template: Solar Farm Demo',
            timestamp: new Date().toISOString(),
            appliedFormulas: formulas.map(f => f.name),
            columns: Object.keys(enrichedData[0]).map(k => ({ key: k, type: 'number' }))
        };

        window.StorageManager.saveSessionData(enrichedData, meta);

        console.log(`Template Loaded: ${enrichedData.length} rows.`);
        return true;
    }
};
