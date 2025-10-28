// Aircraft Models with Real Specifications
class Aircraft {
    constructor(type, callsign, x, y, heading, altitude, speed) {
        this.type = type;
        this.callsign = callsign;
        this.x = x;
        this.y = y;
        this.heading = heading;
        this.altitude = altitude;
        this.speed = speed;
        this.fuel = this.getMaxFuel();
        this.maxFuel = this.getMaxFuel();
        this.emergency = false;
        this.selected = false;
        this.targetAltitude = altitude;
        this.targetSpeed = speed;
        this.targetHeading = heading;
        this.flightPath = [];
        this.arrivalTime = null;
        this.departureTime = null;
        this.runwayAssignment = null;
    }

    getMaxFuel() {
        return this.getSpecs().maxFuel;
    }

    getSpecs() {
        return AircraftTypes[this.type];
    }

    update(deltaTime) {
        // Update position based on speed and heading
        const radians = (this.heading * Math.PI) / 180;
        this.x += Math.cos(radians) * this.speed * deltaTime * 0.1;
        this.y += Math.sin(radians) * this.speed * deltaTime * 0.1;

        // Consume fuel
        this.fuel -= this.getFuelConsumption() * deltaTime;
        if (this.fuel < 0) this.fuel = 0;

        // Update flight path
        this.flightPath.push({ x: this.x, y: this.y, time: Date.now() });
        if (this.flightPath.length > 100) {
            this.flightPath.shift();
        }
    }

    getFuelConsumption() {
        const specs = this.getSpecs();
        return specs.fuelConsumptionPerHour / 3600; // per second
    }

    getFuelPercentage() {
        return (this.fuel / this.maxFuel) * 100;
    }

    isLowFuel() {
        return this.getFuelPercentage() < 20;
    }

    setEmergency(type) {
        this.emergency = type;
    }

    clearEmergency() {
        this.emergency = false;
    }

    getDisplayInfo() {
        const specs = this.getSpecs();
        return {
            callsign: this.callsign,
            type: this.type,
            altitude: `${Math.round(this.altitude/1000)} thousand feet`,
            speed: `${Math.round(this.speed)} mph`,
            heading: `${Math.round(this.heading)}°`,
            fuel: `${Math.round(this.getFuelPercentage())}% full`,
            emergency: this.emergency,
            specs: specs
        };
    }
}

// Real Aircraft Specifications
const AircraftTypes = {
    'B777-300ER': {
        name: 'Boeing 777-300ER',
        maxFuel: 181280, // lbs
        fuelConsumptionPerHour: 7500, // lbs/hour
        maxSpeed: 350, // kts (realistic approach speed)
        cruiseSpeed: 280, // kts (realistic cruise speed)
        maxAltitude: 43000, // ft
        cruiseAltitude: 35000, // ft
        wingspan: 212, // ft
        length: 242, // ft
        maxTakeoffWeight: 775000, // lbs
        runwayRequirement: 10000, // ft
        passengerCapacity: 396,
        range: 7930, // nm
        manufacturer: 'Boeing'
    },
    'A320': {
        name: 'Airbus A320',
        maxFuel: 23800, // lbs
        fuelConsumptionPerHour: 2400, // lbs/hour
        maxSpeed: 320, // kts (realistic approach speed)
        cruiseSpeed: 250, // kts (realistic cruise speed)
        maxAltitude: 39000, // ft
        cruiseAltitude: 35000, // ft
        wingspan: 111, // ft
        length: 123, // ft
        maxTakeoffWeight: 172000, // lbs
        runwayRequirement: 6000, // ft
        passengerCapacity: 180,
        range: 3300, // nm
        manufacturer: 'Airbus'
    },
    'B737-800': {
        name: 'Boeing 737-800',
        maxFuel: 26020, // lbs
        fuelConsumptionPerHour: 2500, // lbs/hour
        maxSpeed: 320, // kts (realistic approach speed)
        cruiseSpeed: 250, // kts (realistic cruise speed)
        maxAltitude: 41000, // ft
        cruiseAltitude: 35000, // ft
        wingspan: 117, // ft
        length: 129, // ft
        maxTakeoffWeight: 174200, // lbs
        runwayRequirement: 6000, // ft
        passengerCapacity: 189,
        range: 3200, // nm
        manufacturer: 'Boeing'
    },
    'A380': {
        name: 'Airbus A380',
        maxFuel: 320000, // lbs
        fuelConsumptionPerHour: 12000, // lbs/hour
        maxSpeed: 350, // kts (realistic approach speed)
        cruiseSpeed: 280, // kts (realistic cruise speed)
        maxAltitude: 43000, // ft
        cruiseAltitude: 35000, // ft
        wingspan: 261, // ft
        length: 238, // ft
        maxTakeoffWeight: 1268000, // lbs
        runwayRequirement: 12000, // ft
        passengerCapacity: 853,
        range: 8000, // nm
        manufacturer: 'Airbus'
    },
    'B787-9': {
        name: 'Boeing 787-9 Dreamliner',
        maxFuel: 126372, // lbs
        fuelConsumptionPerHour: 5500, // lbs/hour
        maxSpeed: 350, // kts (realistic approach speed)
        cruiseSpeed: 280, // kts (realistic cruise speed)
        maxAltitude: 43000, // ft
        cruiseAltitude: 35000, // ft
        wingspan: 197, // ft
        length: 206, // ft
        maxTakeoffWeight: 560000, // lbs
        runwayRequirement: 9000, // ft
        passengerCapacity: 296,
        range: 7635, // nm
        manufacturer: 'Boeing'
    },
    'A350-900': {
        name: 'Airbus A350-900',
        maxFuel: 139100, // lbs
        fuelConsumptionPerHour: 5800, // lbs/hour
        maxSpeed: 350, // kts (realistic approach speed)
        cruiseSpeed: 280, // kts (realistic cruise speed)
        maxAltitude: 43100, // ft
        cruiseAltitude: 35000, // ft
        wingspan: 212, // ft
        length: 219, // ft
        maxTakeoffWeight: 617295, // lbs
        runwayRequirement: 9000, // ft
        passengerCapacity: 325,
        range: 8100, // nm
        manufacturer: 'Airbus'
    },
    'CRJ-900': {
        name: 'Bombardier CRJ-900',
        maxFuel: 18500, // lbs
        fuelConsumptionPerHour: 1800, // lbs/hour
        maxSpeed: 280, // kts (realistic approach speed)
        cruiseSpeed: 220, // kts (realistic cruise speed)
        maxAltitude: 37000, // ft
        cruiseAltitude: 35000, // ft
        wingspan: 90, // ft
        length: 118, // ft
        maxTakeoffWeight: 84000, // lbs
        runwayRequirement: 5000, // ft
        passengerCapacity: 90,
        range: 1800, // nm
        manufacturer: 'Bombardier'
    },
    'E190': {
        name: 'Embraer E190',
        maxFuel: 20000, // lbs
        fuelConsumptionPerHour: 1900, // lbs/hour
        maxSpeed: 280, // kts (realistic approach speed)
        cruiseSpeed: 220, // kts (realistic cruise speed)
        maxAltitude: 37000, // ft
        cruiseAltitude: 35000, // ft
        wingspan: 94, // ft
        length: 118, // ft
        maxTakeoffWeight: 105000, // lbs
        runwayRequirement: 5000, // ft
        passengerCapacity: 106,
        range: 2400, // nm
        manufacturer: 'Embraer'
    }
};

// Aircraft Generator for creating random aircraft
class AircraftGenerator {
    static generateRandomAircraft() {
        const types = Object.keys(AircraftTypes);
        const type = types[Math.floor(Math.random() * types.length)];
        const callsign = this.generateCallsign();
        
        // Random position around the radar screen
        const angle = Math.random() * 2 * Math.PI;
        const distance = 200 + Math.random() * 300;
        const x = 400 + Math.cos(angle) * distance;
        const y = 300 + Math.sin(angle) * distance;
        
        const specs = AircraftTypes[type];
        const altitude = 20000 + Math.random() * 20000; // 20,000 - 40,000 ft
        const speed = specs.cruiseSpeed + (Math.random() - 0.5) * 20; // ±10 kts from cruise (more realistic)
        const heading = Math.random() * 360;
        
        return new Aircraft(type, callsign, x, y, heading, altitude, speed);
    }

    static generateCallsign() {
        const airlines = [
            'UAL', 'AAL', 'DAL', 'SWA', 'JBU', 'BAW', 'AFR', 'DLH',
            'KLM', 'IBE', 'EZY', 'RYR', 'SAS', 'FIN', 'AFL', 'SIA',
            'JAL', 'ANA', 'CXA', 'THA', 'QFA', 'VIR', 'EIN', 'WZZ'
        ];
        
        const airline = airlines[Math.floor(Math.random() * airlines.length)];
        const number = Math.floor(Math.random() * 9999) + 1;
        
        return `${airline}${number}`;
    }

    static generateDepartureAircraft() {
        const aircraft = this.generateRandomAircraft();
        aircraft.departureTime = Date.now() + Math.random() * 300000; // Next 5 minutes
        aircraft.altitude = 0;
        aircraft.speed = 0;
        aircraft.heading = Math.random() * 360;
        return aircraft;
    }

    static generateArrivalAircraft() {
        const aircraft = this.generateRandomAircraft();
        aircraft.arrivalTime = Date.now() + Math.random() * 600000; // Next 10 minutes
        aircraft.altitude = 30000 + Math.random() * 10000;
        aircraft.speed = aircraft.getSpecs().cruiseSpeed;
        return aircraft;
    }
}

// Emergency Types
const EmergencyTypes = {
    LOW_FUEL: {
        name: 'Low Fuel Emergency',
        description: 'Aircraft has less than 20% fuel remaining',
        urgency: 'HIGH',
        mathRequired: 'fuel_calculation'
    },
    ENGINE_FAILURE: {
        name: 'Engine Failure',
        description: 'One engine has failed, requiring immediate landing',
        urgency: 'CRITICAL',
        mathRequired: 'runway_calculation'
    },
    MEDICAL_EMERGENCY: {
        name: 'Medical Emergency',
        description: 'Passenger requires immediate medical attention',
        urgency: 'HIGH',
        mathRequired: 'time_calculation'
    },
    WEATHER_DIVERSION: {
        name: 'Weather Diversion',
        description: 'Aircraft needs to divert due to severe weather',
        urgency: 'MEDIUM',
        mathRequired: 'distance_calculation'
    },
    COMMUNICATION_LOSS: {
        name: 'Communication Loss',
        description: 'Aircraft has lost radio contact',
        urgency: 'MEDIUM',
        mathRequired: 'position_calculation'
    }
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Aircraft, AircraftTypes, AircraftGenerator, EmergencyTypes };
}
