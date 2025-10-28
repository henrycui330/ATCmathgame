// Math Problems for ATC Game
class MathProblemGenerator {
    constructor() {
        this.problemTypes = {
            geometry: this.generateGeometryProblem.bind(this),
            navigation: this.generateNavigationProblem.bind(this),
            time_calculation: this.generateTimeProblem.bind(this),
            flight_ordering: this.generateFlightOrderingProblem.bind(this)
        };
    }

    generateMultipleChoiceOptions(correctAnswer, numOptions = 4, variance = 20) {
        const options = [correctAnswer];
        
        // Generate incorrect options
        while (options.length < numOptions) {
            let option;
            if (correctAnswer === 0) {
                // For yes/no questions
                option = Math.random() < 0.5 ? 0 : 1;
            } else if (correctAnswer === 1) {
                // For yes/no questions
                option = Math.random() < 0.5 ? 0 : 1;
            } else {
                // For numeric answers
                const variation = (Math.random() - 0.5) * variance * 2;
                option = Math.round(correctAnswer + variation);
                
                // Ensure positive values for most problems
                if (option < 0) option = Math.abs(option);
            }
            
            // Avoid duplicates
            if (!options.includes(option)) {
                options.push(option);
            }
        }
        
        // Shuffle options
        for (let i = options.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [options[i], options[j]] = [options[j], options[i]];
        }
        
        return options;
    }

    generateProblem(aircraft, emergencyType = null) {
        if (emergencyType && emergencyType.mathRequired) {
            return this.problemTypes[emergencyType.mathRequired](aircraft, emergencyType);
        }
        
        // Random problem type for normal operations
        const types = Object.keys(this.problemTypes);
        const type = types[Math.floor(Math.random() * types.length)];
        return this.problemTypes[type](aircraft);
    }





    generateNavigationProblem(aircraft) {
        // Generate runway and plane headings
        const runwayHeading = Math.round(Math.random() * 360 / 10) * 10; // Round to nearest 10 degrees
        const planeHeading = Math.round(Math.random() * 360 / 10) * 10; // Round to nearest 10 degrees
        
        // Calculate the turn needed (shortest path)
        let turnNeeded = runwayHeading - planeHeading;
        if (turnNeeded > 180) turnNeeded -= 360;
        if (turnNeeded < -180) turnNeeded += 360;
        
        const correctAnswer = turnNeeded;
        const options = this.generateMultipleChoiceOptions(correctAnswer, 4, 20);

        return {
            type: 'navigation',
            difficulty: 'normal',
            question: `🧭 The runway is facing ${runwayHeading} degrees! ` +
                     `The ${aircraft.type} plane is facing ${planeHeading} degrees! ` +
                     `Help it navigate to the direction of the runway! ` +
                     `How many degrees does the plane need to turn?`,
            options: options,
            data: { runwayHeading, planeHeading, turnNeeded },
            answer: correctAnswer,
            explanation: `Perfect! The plane needs to turn ${correctAnswer} degrees to face the runway! ` +
                       `${correctAnswer > 0 ? 'Turn right' : 'Turn left'} ${Math.abs(correctAnswer)} degrees! 🛩️`
        };
    }

    generateGeometryProblem(aircraft) {
        const problemTypes = [
            {
                name: 'angle_calculation',
                question: (angle1, angle2) => 
                    `📐 The ${aircraft.type} plane is flying between two landmarks. ` +
                    `The angle to landmark A is ${angle1}°. ` +
                    `The angle to landmark B is ${angle2}°. ` +
                    `What is the angle between the two landmarks?`,
                calculate: (angle1, angle2) => Math.abs(angle1 - angle2),
                answerFormat: (answer) => Math.round(answer)
            },
            {
                name: 'triangle_area',
                question: (base, height) => 
                    `📐 The ${aircraft.type} plane's flight path forms a triangle. ` +
                    `The base is ${base} miles and height is ${height} miles. ` +
                    `What is the area of the triangle?`,
                calculate: (base, height) => (base * height) / 2,
                answerFormat: (answer) => Math.round(answer)
            },
            {
                name: 'circle_circumference',
                question: (radius) => 
                    `📐 The ${aircraft.type} plane is flying in a circle with radius ${radius} miles. ` +
                    `What is the circumference of the circle? (Use π ≈ 3.14)`,
                calculate: (radius) => 2 * 3.14 * radius,
                answerFormat: (answer) => Math.round(answer)
            },
            {
                name: 'rectangle_perimeter',
                question: (length, width) => 
                    `📐 The ${aircraft.type} plane's flight zone is a rectangle. ` +
                    `Length: ${length} km, Width: ${width} km. ` +
                    `What is the perimeter?`,
                calculate: (length, width) => 2 * (length + width),
                answerFormat: (answer) => Math.round(answer)
            },
            {
                name: 'coordinate_distance',
                question: (x1, y1, x2, y2) => 
                    `📐 The ${aircraft.type} plane is at (${x1}, ${y1}). ` +
                    `The airport is at (${x2}, ${y2}). ` +
                    `How far apart are they? (Use the distance formula)`,
                calculate: (x1, y1, x2, y2) => Math.sqrt((x2-x1)**2 + (y2-y1)**2),
                answerFormat: (answer) => Math.round(answer)
            }
        ];

        const problemType = problemTypes[Math.floor(Math.random() * problemTypes.length)];
        let question, answer, data;

        if (problemType.name === 'angle_calculation') {
            const angle1 = Math.round(Math.random() * 180);
            const angle2 = Math.round(Math.random() * 180);
            question = problemType.question(angle1, angle2);
            answer = problemType.calculate(angle1, angle2);
            data = { angle1, angle2, angle: answer };
        } else if (problemType.name === 'triangle_area') {
            const base = 10 + Math.random() * 40; // 10-50 miles
            const height = 10 + Math.random() * 40; // 10-50 miles
            question = problemType.question(Math.round(base), Math.round(height));
            answer = problemType.calculate(base, height);
            data = { base: Math.round(base), height: Math.round(height), area: answer };
        } else if (problemType.name === 'circle_circumference') {
            const radius = 5 + Math.random() * 20; // 5-25 miles
            question = problemType.question(Math.round(radius));
            answer = problemType.calculate(radius);
            data = { radius: Math.round(radius), circumference: answer };
        } else if (problemType.name === 'rectangle_perimeter') {
            const length = 5 + Math.random() * 15; // 5-20 km (easier numbers)
            const width = 5 + Math.random() * 15; // 5-20 km (easier numbers)
            question = problemType.question(Math.round(length), Math.round(width));
            answer = problemType.calculate(length, width);
            data = { length: Math.round(length), width: Math.round(width), perimeter: answer };
        } else if (problemType.name === 'coordinate_distance') {
            const x1 = Math.round(Math.random() * 100);
            const y1 = Math.round(Math.random() * 100);
            const x2 = Math.round(Math.random() * 100);
            const y2 = Math.round(Math.random() * 100);
            question = problemType.question(x1, y1, x2, y2);
            answer = problemType.calculate(x1, y1, x2, y2);
            data = { x1, y1, x2, y2, distance: answer };
        }

        const correctAnswer = problemType.answerFormat(answer);
        const options = this.generateMultipleChoiceOptions(correctAnswer, 4, 10);

        return {
            type: 'geometry',
            difficulty: 'normal',
            question,
            options,
            data,
            answer: correctAnswer,
            explanation: `Great geometry work! ${problemType.name.replace('_', ' ')} calculation completed! 📐✨`
        };
    }

    generateTimeProblem(aircraft) {
        const scenarios = [
            {
                name: 'departure_time',
                question: (currentHour, currentMin, departureHour, departureMin) => 
                    `⏰ The ${aircraft.type} plane is scheduled to depart at ${departureHour}:${departureMin.toString().padStart(2, '0')}. ` +
                    `Current time is ${currentHour}:${currentMin.toString().padStart(2, '0')}. ` +
                    `How many minutes until departure?`,
                calculate: (currentHour, currentMin, departureHour, departureMin) => {
                    const currentTotal = currentHour * 60 + currentMin;
                    const departureTotal = departureHour * 60 + departureMin;
                    return departureTotal - currentTotal;
                }
            },
            {
                name: 'flight_duration',
                question: (departureHour, departureMin, arrivalHour, arrivalMin) => 
                    `⏰ The ${aircraft.type} plane departs at ${departureHour}:${departureMin.toString().padStart(2, '0')} ` +
                    `and arrives at ${arrivalHour}:${arrivalMin.toString().padStart(2, '0')}. ` +
                    `How long is the flight? (minutes)`,
                calculate: (departureHour, departureMin, arrivalHour, arrivalMin) => {
                    const departureTotal = departureHour * 60 + departureMin;
                    const arrivalTotal = arrivalHour * 60 + arrivalMin;
                    return arrivalTotal - departureTotal;
                }
            },
            {
                name: 'delay_calculation',
                question: (scheduledHour, scheduledMin, actualHour, actualMin) => 
                    `⏰ The ${aircraft.type} plane was supposed to leave at ${scheduledHour}:${scheduledMin.toString().padStart(2, '0')}. ` +
                    `It actually left at ${actualHour}:${actualMin.toString().padStart(2, '0')}. ` +
                    `How many minutes was it delayed?`,
                calculate: (scheduledHour, scheduledMin, actualHour, actualMin) => {
                    const scheduledTotal = scheduledHour * 60 + scheduledMin;
                    const actualTotal = actualHour * 60 + actualMin;
                    return actualTotal - scheduledTotal;
                }
            }
        ];

        const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
        let question, answer, data;

        if (scenario.name === 'departure_time') {
            const currentHour = 8 + Math.floor(Math.random() * 8); // 8 AM to 4 PM
            const currentMin = Math.floor(Math.random() * 60);
            const departureHour = currentHour + Math.floor(Math.random() * 3) + 1; // 1-3 hours later
            const departureMin = Math.floor(Math.random() * 60);
            
            question = scenario.question(currentHour, currentMin, departureHour, departureMin);
            answer = scenario.calculate(currentHour, currentMin, departureHour, departureMin);
            data = { currentHour, currentMin, departureHour, departureMin };
        } else if (scenario.name === 'flight_duration') {
            const departureHour = 8 + Math.floor(Math.random() * 8); // 8 AM to 4 PM
            const departureMin = Math.floor(Math.random() * 60);
            const flightMinutes = 30 + Math.floor(Math.random() * 120); // 30-150 minutes
            const arrivalHour = departureHour + Math.floor(flightMinutes / 60);
            const arrivalMin = departureMin + (flightMinutes % 60);
            
            question = scenario.question(departureHour, departureMin, arrivalHour, arrivalMin);
            answer = scenario.calculate(departureHour, departureMin, arrivalHour, arrivalMin);
            data = { departureHour, departureMin, arrivalHour, arrivalMin };
        } else {
            const scheduledHour = 8 + Math.floor(Math.random() * 8); // 8 AM to 4 PM
            const scheduledMin = Math.floor(Math.random() * 60);
            const delayMinutes = Math.floor(Math.random() * 60); // 0-60 minutes delay
            const actualHour = scheduledHour + Math.floor((scheduledMin + delayMinutes) / 60);
            const actualMin = (scheduledMin + delayMinutes) % 60;
            
            question = scenario.question(scheduledHour, scheduledMin, actualHour, actualMin);
            answer = scenario.calculate(scheduledHour, scheduledMin, actualHour, actualMin);
            data = { scheduledHour, scheduledMin, actualHour, actualMin };
        }

        const correctAnswer = Math.max(0, Math.round(answer));
        const options = this.generateMultipleChoiceOptions(correctAnswer, 4, 5);

        return {
            type: 'time_calculation',
            difficulty: 'normal',
            question,
            options,
            data,
            answer: correctAnswer,
            explanation: `Great time calculation! ${scenario.name.replace('_', ' ')} problem solved! ⏰✨`
        };
    }

    generateFlightOrderingProblem(aircraft) {
        // Generate 3 unique flights (no times shown to the player)
        const airlines = ['UA', 'AA', 'DL', 'SW', 'WN', 'B6'];
        const flightNumbers = ['123', '456', '789', '234', '567', '890'];
        const makeFlight = () => `${airlines[Math.floor(Math.random() * airlines.length)]}${flightNumbers[Math.floor(Math.random() * flightNumbers.length)]}`;

        const set = new Set();
        while (set.size < 3) set.add(makeFlight());
        const order = Array.from(set);

        // Shuffle to create a hidden true order: [first, second, third]
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }

        const beforeFlight = order[0];
        const middleFlight = order[1];
        const afterFlight  = order[2];

        // Relational clue without explicit times
        const question = `✈️ BONUS QUESTION! Use the clue to order the flights:\n` +
                         `- Flight ${middleFlight} leaves before Flight ${afterFlight} but after Flight ${beforeFlight}.\n\n` +
                         `Which flight leaves FIRST?`;

        // Options: all three real flights + one distractor
        const options = [beforeFlight, middleFlight, afterFlight];
        let distractor = makeFlight();
        while (options.includes(distractor)) distractor = makeFlight();
        options.push(distractor);

        // Shuffle options
        for (let i = options.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [options[i], options[j]] = [options[j], options[i]];
        }

        return {
            type: 'flight_ordering',
            difficulty: 'bonus',
            question,
            options,
            data: { flights: order.map(f => ({ flight: f })), correctOrder: [beforeFlight, middleFlight, afterFlight] },
            answer: beforeFlight,
            explanation: `Correct! ${beforeFlight} leaves first, then ${middleFlight}, and finally ${afterFlight}. 🎉`
        };
    }

    checkAnswer(problem, userAnswer) {
        if (problem.type === 'flight_ordering') {
            // For flight ordering, compare the selected flight code
            const isCorrect = userAnswer === problem.answer;
            return {
                correct: isCorrect,
                correctAnswer: problem.answer,
                explanation: problem.explanation
            };
        }
        
        const tolerance = problem.tolerance || 0;
        const difference = Math.abs(userAnswer - problem.answer);
        const isCorrect = difference <= tolerance;
        
        return {
            correct: isCorrect,
            userAnswer,
            correctAnswer: problem.answer,
            difference,
            tolerance,
            explanation: problem.explanation
        };
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MathProblemGenerator };
}
