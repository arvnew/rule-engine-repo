/**
 * SimpleChart.js
 * A lightweight, zero-dependency Canvas charting library.
 * Supports: Line, Bar, Doughnut
 */
class SimpleChart {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.padding = 40;
        this.colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

        // Handle High DPI
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.ctx.scale(dpr, dpr);
        this.width = rect.width;
        this.height = rect.height;

        this.isDark = document.body.getAttribute('data-theme') === 'dark';
        this.textColor = this.isDark ? '#cbd5e1' : '#64748b';
        this.gridColor = this.isDark ? '#334155' : '#e2e8f0';
    }

    clear() {
        this.ctx.clearRect(0, 0, this.width, this.height);
    }

    /**
     * Generic render method for compatibility with dashboard config
     * @param {Object} config { type: 'bar'|'line', labels: [], datasets: [{ label, data }] }
     */
    render(config) {
        if (!config || !config.datasets || config.datasets.length === 0) return;

        const dataset = config.datasets[0];
        const title = dataset.label || '';

        if (config.type === 'bar') {
            this.renderBar(config.labels, dataset.data, title);
        } else if (config.type === 'line') {
            this.renderLine(config.labels, dataset.data, title);
        }
    }

    /**
     * Renders a Bar Chart
     * @param {string[]} labels 
     * @param {number[]} data 
     * @param {string} title 
     */
    renderBar(labels, data, title) {
        this.clear();
        let max = Math.max(...data, 0) * 1.1; // Ensure non-negative and scaled
        if (max === 0) max = 1; // Prevent division by zero

        const chartHeight = this.height - this.padding * 2;
        const chartWidth = this.width - this.padding * 2;
        const barWidth = (chartWidth / data.length) * 0.6;
        const gap = (chartWidth / data.length) * 0.4;

        this.drawTitle(title);
        this.drawAxes(labels, max);

        data.forEach((val, i) => {
            const x = this.padding + (i * (barWidth + gap)) + gap / 2;
            const barHeight = (val / max) * chartHeight;
            const y = this.height - this.padding - barHeight;

            this.ctx.fillStyle = this.colors[i % this.colors.length];
            this.ctx.beginPath();
            // Use simple rect if roundRect is missing (compat) or just roundRect
            if (this.ctx.roundRect) {
                this.ctx.roundRect(x, y, barWidth, barHeight, 4);
            } else {
                this.ctx.rect(x, y, barWidth, barHeight);
            }
            this.ctx.fill();

            // Value Label
            this.ctx.fillStyle = this.textColor;
            this.ctx.font = '10px Inter';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(val.toFixed(1), x + barWidth / 2, y - 5);
        });
    }

    /**
     * Renders a Line Chart
     * @param {string[]} labels 
     * @param {number[]} data 
     * @param {string} title 
     */
    renderLine(labels, data, title) {
        this.clear();
        const max = Math.max(...data);
        const min = Math.min(...data);
        let range = max - min;
        if (range === 0) range = 1; // Prevent division by zero if flat line.

        // Add padding to range so line isn't stuck to top/bottom
        const drawMin = min - (range * 0.1);
        const drawMax = max + (range * 0.1);
        const drawRange = drawMax - drawMin;

        const chartHeight = this.height - this.padding * 2;
        const chartWidth = this.width - this.padding * 2;
        const stepX = chartWidth / (Math.max(data.length - 1, 1)); // Prevent div by zero for single point

        this.drawTitle(title);
        // Simplified Axis for Line
        this.ctx.strokeStyle = this.gridColor;
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(this.padding, this.height - this.padding);
        this.ctx.lineTo(this.width - this.padding, this.height - this.padding);
        this.ctx.stroke();

        // Draw Line
        this.ctx.beginPath();
        this.ctx.strokeStyle = this.colors[0];
        this.ctx.lineWidth = 3;

        const points = data.map((val, i) => {
            const x = this.padding + (i * stepX);
            const y = this.height - this.padding - ((val - drawMin) / drawRange) * chartHeight;
            return { x, y };
        });

        if (points.length > 0) {
            this.ctx.moveTo(points[0].x, points[0].y);
            // Smooth curve (simple bezier or just line for now)
            for (let i = 1; i < points.length; i++) {
                this.ctx.lineTo(points[i].x, points[i].y);
            }
            this.ctx.stroke();

            // Gradient Fill
            const gradient = this.ctx.createLinearGradient(0, this.padding, 0, this.height - this.padding);
            gradient.addColorStop(0, this.colors[0] + '80'); // 50% opacity
            gradient.addColorStop(1, this.colors[0] + '00'); // 0% opacity
            this.ctx.fillStyle = gradient;
            this.ctx.lineTo(points[points.length - 1].x, this.height - this.padding);
            this.ctx.lineTo(points[0].x, this.height - this.padding);
            this.ctx.fill();

            // Dots
            points.forEach(p => {
                this.ctx.beginPath();
                this.ctx.fillStyle = '#fff';
                this.ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.strokeStyle = this.colors[0];
                this.ctx.stroke();
            });
        }
    }

    drawAxes(labels, maxVal) {
        this.ctx.strokeStyle = this.gridColor;
        this.ctx.lineWidth = 1;

        // Y Axis Line
        this.ctx.beginPath();
        this.ctx.moveTo(this.padding, this.padding);
        this.ctx.lineTo(this.padding, this.height - this.padding);
        this.ctx.stroke();

        // X Axis Line
        this.ctx.beginPath();
        this.ctx.moveTo(this.padding, this.height - this.padding);
        this.ctx.lineTo(this.width - this.padding, this.height - this.padding);
        this.ctx.stroke();

        // X Labels (Skip some if too many)
        this.ctx.fillStyle = this.textColor;
        this.ctx.textAlign = 'center';
        this.ctx.font = '11px Inter';

        const skip = Math.ceil(labels.length / 6);
        labels.forEach((lbl, i) => {
            if (i % skip === 0) {
                const x = this.padding + (i * (this.width - this.padding * 2) / labels.length);
                this.ctx.fillText(lbl, x + 10, this.height - this.padding + 15);
            }
        });
    }

    drawTitle(text) {
        this.ctx.fillStyle = this.textColor;
        this.ctx.font = 'bold 14px Inter';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(text, this.padding, 20);
    }
}

window.SimpleChart = SimpleChart;
