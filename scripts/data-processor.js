/**
 * Data Processor Module
 * Handles loading, parsing, and schema detection of telemetry data.
 */

const DataProcessor = {
    data: [],
    schema: {
        dimensions: [], // Potential GroupBy columns (strings, dates, booleans)
        fields: []      // Potential Metrics (numbers)
    },

    /**
     * Loads and parses JSON data from a file or string.
     * @param {string} jsonContent 
     * @returns {Promise<Array>} Parsed data array
     */
    async loadData(jsonContent) {
        try {
            const data = JSON.parse(jsonContent);
            return this.setData(data);
        } catch (e) {
            console.error("Error parsing JSON:", e);
            throw e;
        }
    },

    /**
     * Sets the data directly.
     * @param {Array} data 
     * @returns {Array} The data
     */
    setData(data) {
        if (!Array.isArray(data)) {
            throw new Error("Data must be an array.");
        }
        if (data.length === 0) {
            throw new Error("Data array is empty.");
        }
        this.data = data;
        return data;
    },

    /**
     * Detects schema from the loaded data.
     * Scans the first few records to identify dimensions and fields.
     */
    detectSchema() {
        if (!this.data || this.data.length === 0) return this.schema;

        const sampleSize = Math.min(this.data.length, 50);
        const dimensionSet = new Set();
        const fieldSet = new Set();

        // Scan a sample of records to find all possible keys
        for (let i = 0; i < sampleSize; i++) {
            const record = this.data[i];
            Object.keys(record).forEach(key => {
                const value = record[key];
                const type = typeof value;

                if (type === 'number') {
                    fieldSet.add(key);
                } else if (type === 'string' || type === 'boolean') {
                    dimensionSet.add(key);
                }
                // Ignore objects/arrays for now as per simple pivot requirements
            });
        }

        this.schema = {
            dimensions: Array.from(dimensionSet),
            fields: Array.from(fieldSet)
        };

        console.log("Schema Detected:", this.schema);
        return this.schema;
    }
};

window.DataProcessor = DataProcessor;
