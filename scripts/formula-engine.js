/**
 * Business Formula Engine
 * Parses and evaluates user-defined formulas against data rows.
 */
const FormulaEngine = {

    /**
     * extracts potential variable names from a formula string.
     * @param {string} formula 
     * @returns {string[]} Array of potential variable names
     */
    extractVariables(formula) {
        // Matches valid identifiers: identifiers that start with a letter/_, followed by alphanumerics
        // Excludes common JS math keywords/reserved words to avoid false positives
        const tokenRegex = /[a-zA-Z_][a-zA-Z0-9_]*/g;
        const tokens = formula.match(tokenRegex) || [];

        const reserved = new Set([
            'Math', 'true', 'false', 'null', 'undefined', 'return', 'if', 'else',
            'pow', 'min', 'max', 'round', 'ceil', 'floor', 'abs', 'random'
        ]);

        return [...new Set(tokens.filter(t => !reserved.has(t)))];
    },

    /**
     * Validates a formula against a list of available fields.
     * @param {string} formula 
     * @param {string[]} availableFields 
     * @returns {Object} { isValid: boolean, error: string|null, variables: string[] }
     */
    validate(formula, availableFields) {
        if (!formula || !formula.trim()) {
            return { isValid: false, error: "Formula cannot be empty." };
        }

        const variables = this.extractVariables(formula);
        const missing = variables.filter(v => !availableFields.includes(v));

        if (missing.length > 0) {
            return {
                isValid: false,
                error: `Unknown variables: ${missing.join(', ')}`,
                variables
            };
        }

        // Syntax Check using a dry run with dummy data
        try {
            const dummyRow = variables.reduce((acc, v) => ({ ...acc, [v]: 1 }), {});
            this.evaluate(formula, dummyRow);
            return { isValid: true, error: null, variables };
        } catch (e) {
            return { isValid: false, error: "Syntax Error: " + e.message, variables };
        }
    },

    /**
     * Evaluates a formula for a specific data row.
     * @param {string} formula 
     * @param {Object} row 
     * @returns {number|string|boolean} Calculation result
     */
    evaluate(formula, row) {
        // Create a function that destructs the row properties into local scope
        // valid way: new Function('row', 'with(row) { return ... }') - but 'with' is tricky in strict mode.
        // clean way: new Function(...keys, 'return ' + formula)(...values)

        const keys = Object.keys(row);
        const values = Object.values(row);

        // We append 'Math' functions to be globally available or destruct them?
        // Let's just allow global Math usage in formula (e.g. Math.max) natively.

        try {
            const func = new Function(...keys, `return ${formula};`);
            return func(...values);
        } catch (e) {
            // Only throw, let caller handle
            throw e;
        }
    }
};

window.FormulaEngine = FormulaEngine;
