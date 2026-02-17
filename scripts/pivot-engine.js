/**
 * Pivot Engine Module
 * generic pivot logic to group and aggregate data.
 */

const PivotEngine = {
    /**
     * Groups data and calculates metrics.
     * @param {Array} data - Raw data array
     * @param {Object} config - { groupBy: [], fields: [], aggregations: [] }
     * @returns {Object} { columns: [], rows: [] }
     */
    buildGenericPivot(data, config) {
        const { groupBy, fields, aggregations } = config;

        if (!data || data.length === 0) return { columns: [], rows: [] };
        if (!groupBy || groupBy.length === 0) return { columns: [], rows: data }; // No grouping, return raw? Or just empty?

        const start = performance.now();
        const groups = new Map();

        // 1. Grouping Pass
        data.forEach(record => {
            // Create a unique key for the group
            const groupKey = groupBy.map(dim => record[dim]).join('|||'); // Separator

            if (!groups.has(groupKey)) {
                groups.set(groupKey, {
                    _key: groupKey,
                    _count: 0,
                    _dims: {}, // Store dimension values
                    _sums: {}, // Running totals for fields
                    _mins: {},
                    _maxs: {},
                    _values: {} // For storing all values if needed (e.g. median - skipped for now)
                });

                // Initialize dimension values
                groupBy.forEach(dim => {
                    groups.get(groupKey)._dims[dim] = record[dim];
                });

                // Initialize metric accumulators
                fields.forEach(field => {
                    groups.get(groupKey)._sums[field] = 0;
                    groups.get(groupKey)._mins[field] = Number.MAX_VALUE;
                    groups.get(groupKey)._maxs[field] = Number.MIN_VALUE;
                });
            }

            const group = groups.get(groupKey);
            group._count++;

            fields.forEach(field => {
                const val = record[field];
                if (typeof val === 'number') {
                    group._sums[field] += val;
                    if (val < group._mins[field]) group._mins[field] = val;
                    if (val > group._maxs[field]) group._maxs[field] = val;
                }
            });
        });

        // 2. Aggregation Pass
        const rows = [];
        const resultFields = [];

        // Define column structure based on selection
        const columns = groupBy.map(dim => ({ key: dim, title: this.formatTitle(dim) }));

        // Add metric columns
        fields.forEach(field => {
            aggregations.forEach(agg => {
                const colKey = `${field}_${agg}`;
                columns.push({ key: colKey, title: `${this.formatTitle(field)} (${agg.toUpperCase()})` });
                resultFields.push({ field, agg, colKey });
            });
        });

        groups.forEach(group => {
            const row = { ...group._dims };

            resultFields.forEach(({ field, agg, colKey }) => {
                let value = 0;
                switch (agg) {
                    case 'sum':
                        value = group._sums[field];
                        break;
                    case 'avg':
                        value = group._sums[field] / group._count;
                        break;
                    case 'min':
                        value = group._mins[field];
                        break;
                    case 'max':
                        value = group._maxs[field];
                        break;
                    case 'count':
                        value = group._count;
                        break;
                }
                // Round to 2 decimals for cleaner display
                row[colKey] = typeof value === 'number' ? Math.round(value * 100) / 100 : value;
            });

            rows.push(row);
        });

        console.log(`Pivot computed in ${performance.now() - start}ms for ${data.length} records.`);

        return { columns, rows };
    },

    formatTitle(key) {
        // CamelCase to Title Case
        return key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .trim();
    }
};

window.PivotEngine = PivotEngine;
