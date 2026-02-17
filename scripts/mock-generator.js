/**
 * Mock Data Generator
 * Generates large datasets based on device type and data source selection.
 */
class MockGenerator {
    constructor() {
        this.deviceTypes = ['Solar Panel', 'Wind Turbine', 'Battery System', 'Smart Meter'];

        this.devices = {
            'Solar Panel': ['SP-001', 'SP-002', 'SP-003', 'SP-004', 'SP-005'],
            'Wind Turbine': ['WT-A100', 'WT-A200', 'WT-B100', 'WT-B200'],
            'Battery System': ['BATT-X1', 'BATT-X2', 'BATT-Y1'],
            'Smart Meter': ['SM-Home-01', 'SM-Home-02', 'SM-Ind-01']
        };

        this.dataSources = {
            'Solar Panel': ['Telemetry', 'Maintenance Logs', 'Efficiency Audit'],
            'Wind Turbine': ['Telemetry', 'Vibration Analysis', 'Wind Logs'],
            'Battery System': ['Charge Cycles', 'Temperature Logs', 'Health Check'],
            'Smart Meter': ['Consumption', 'Outage Logs', 'Voltage Quality']
        };

        this.schemas = {
            'Telemetry': (deviceId, customDate) => {
                // Realistic Solar Curve Logic
                const date = customDate ? new Date(customDate) : new Date(this.randomDate());
                const hour = date.getHours() + (date.getMinutes() / 60);

                // Solar Bell Curve (Peak at 12:00, 0 at night)
                // Normalize 6am-6pm map to 0-PI
                let solarFactor = 0;
                if (hour > 6 && hour < 18) {
                    const x = (hour - 6) / 12 * Math.PI; // 0 to PI
                    solarFactor = Math.sin(x);
                }

                // Add variance (clouds)
                const weatherNoise = Math.random() * 0.2;
                const output = Math.max(0, (solarFactor - weatherNoise) * 150); // 150 max kw

                // Temp correlates with solar + lag
                const temp = 15 + (solarFactor * 25) + (Math.random() * 5);

                return {
                    timestamp: date.toISOString(),
                    deviceId: deviceId,
                    output_power: parseFloat(output.toFixed(2)),
                    temperature: parseFloat(temp.toFixed(1)),
                    irradiance: parseFloat((solarFactor * 1000).toFixed(0)),
                    status: output > 0 ? 'Normal' : 'Standby'
                };
            },
            'Maintenance Logs': (deviceId) => ({
                timestamp: this.randomDate(),
                deviceId: deviceId,
                technician: `Tech-${Math.floor(Math.random() * 10)}`,
                action: this.randomChoice(['Inspection', 'Part Replacement', 'Cleaning']),
                durationMinutes: Math.floor(Math.random() * 120) + 15
            }),
            'Efficiency Audit': (deviceId) => ({
                timestamp: this.randomDate(),
                deviceId: deviceId,
                efficiency: Math.random() * 20 + 80, // 80-100%
                auditID: `AUD-${Math.floor(Math.random() * 1000)}`
            }),
            'Vibration Analysis': (deviceId) => ({
                timestamp: this.randomDate(),
                deviceId: deviceId,
                axis: this.randomChoice(['X', 'Y', 'Z']),
                frequency: Math.random() * 500,
                amplitude: Math.random() * 5
            }),
            'Wind Logs': (deviceId) => ({
                timestamp: this.randomDate(),
                deviceId: deviceId,
                windSpeed: Math.random() * 25,
                direction: Math.floor(Math.random() * 360)
            }),
            'Charge Cycles': (deviceId) => ({
                timestamp: this.randomDate(),
                deviceId: deviceId,
                cycleId: `CYC-${Math.floor(Math.random() * 10000)}`,
                startLevel: Math.random() * 20,
                endLevel: Math.random() * 20 + 80
            }),
            'Temperature Logs': (deviceId) => ({
                timestamp: this.randomDate(),
                deviceId: deviceId,
                sensorId: `S-${Math.floor(Math.random() * 5)}`,
                temperature: Math.random() * 40 + 10
            }),
            'Health Check': (deviceId) => ({
                timestamp: this.randomDate(),
                deviceId: deviceId,
                overallHealth: Math.random() * 100,
                capacity: Math.random() * 100
            }),
            'Consumption': (deviceId) => ({
                timestamp: this.randomDate(),
                deviceId: deviceId,
                kwh: Math.random() * 50,
                peakDemand: Math.random() * 10
            }),
            'Outage Logs': (deviceId) => ({
                timestamp: this.randomDate(),
                deviceId: deviceId,
                durationSeconds: Math.floor(Math.random() * 3600),
                cause: this.randomChoice(['Grid Failure', 'Maintenance', 'Unknown'])
            }),
            'Voltage Quality': (deviceId) => ({
                timestamp: this.randomDate(),
                deviceId: deviceId,
                voltage: Math.random() * 20 + 220,
                frequency: Math.random() * 2 + 49
            })

            // Add more schemas as needed...
        };
    }

    getDeviceTypes() {
        return this.deviceTypes;
    }

    getDevices(type) {
        return this.devices[type] || [];
    }

    getDataSources(type) {
        return this.dataSources[type] || [];
    }

    randomDate() {
        const start = new Date(2025, 0, 1);
        const end = new Date();
        return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime())).toISOString();
    }

    randomChoice(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    generateData(deviceType, deviceId, dataSource, count = 1000) {
        console.log(`Generating ${count} records for ${deviceType} - ${deviceId} - ${dataSource}`);
        const data = [];
        const schema = this.schemas[dataSource];

        if (!schema) {
            console.error(`No schema found for data source: ${dataSource}`);
            return [];
        }

        for (let i = 0; i < count; i++) {
            data.push(schema(deviceId));
        }

        return data;
    }

    generateTrend(deviceType, deviceId, dataSource, start, end, count) {
        console.log(`Generating Trend for ${deviceType} - ${deviceId} - ${dataSource}`);
        const data = [];
        const schema = this.schemas[dataSource];

        if (!schema) {
            console.error(`No schema found for data source: ${dataSource}`);
            return [];
        }

        const startTime = new Date(start).getTime();
        const endTime = new Date(end).getTime();
        const step = (endTime - startTime) / count;

        for (let i = 0; i < count; i++) {
            const time = new Date(startTime + (i * step));
            data.push(schema(deviceId, time));
        }

        return data;
    }
}

// Export for usage
window.MockGenerator = new MockGenerator();
