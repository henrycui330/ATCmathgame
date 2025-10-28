// ATC Math Game Engine
class GameEngine {
    constructor() {
        this.canvas = document.getElementById('radarCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.aircraft = [];
        this.selectedAircraft = null;
        this.currentProblem = null;
        this.mathGenerator = new MathProblemGenerator();
        this.gameState = 'playing'; // playing, paused, gameOver
        this.gameMode = 'radar'; // radar, management, emergency
        this.score = 0;
        this.level = 1;
        this.gameTime = 0;
        this.startTime = Date.now();
        this.lastAircraftSpawn = 0;
        this.aircraftSpawnInterval = 15000; // 15 seconds (slower for one-at-a-time)
        this.maxAircraft = 1; // Only one plane at a time
        this.currentAircraft = null; // Track the current plane
        this.problemTimerMs = 0; // countdown in ms
        this.problemTimerActive = false; // is timer running
        this.freezePlane = false; // freeze plane while problem active
        this.landingAircraft = null; // Track aircraft that's landing
        this.landingProgress = 0; // 0-1 progress of landing
        this.lastBonusTime = 0; // Track when last bonus occurred
        this.bonusInterval = 300000; // 5 minutes in milliseconds
        this.isBonusActive = false; // Track if bonus is currently active
        this.emergencies = [];
        this.runways = {
            '09L': { available: true, aircraft: null, timeRemaining: 0, heading: 90 },
            '27R': { available: true, aircraft: null, timeRemaining: 0, heading: 270 }
        };
        this.schedule = {
            departures: [],
            arrivals: []
        };
        
        // Set up canvas with proper dimensions
        this.setupCanvas();
        this.obstacles = this.generateObstacles();
        
        this.setupEventListeners();
        this.initializeGame();
        this.gameLoop();
    }

    setupCanvas() {
        // Set canvas internal resolution
        this.canvas.width = 800;
        this.canvas.height = 600;
        
        // Handle window resize
        window.addEventListener('resize', () => {
            this.resizeCanvas();
        });
        
        // Initial resize
        this.resizeCanvas();
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        const containerRect = container.getBoundingClientRect();
        
        // Calculate aspect ratio
        const aspectRatio = 800 / 600; // 4:3
        let newWidth = containerRect.width;
        let newHeight = containerRect.height;
        
        // Maintain aspect ratio
        if (newWidth / newHeight > aspectRatio) {
            newWidth = newHeight * aspectRatio;
        } else {
            newHeight = newWidth / aspectRatio;
        }
        
        // Apply new dimensions
        this.canvas.style.width = newWidth + 'px';
        this.canvas.style.height = newHeight + 'px';
    }

    setupEventListeners() {
        // Canvas click for aircraft selection
        this.canvas.addEventListener('click', (e) => {
            if (this.gameState !== 'playing') return;
            
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            this.selectAircraftAt(x, y);
        });

        // Answer input
        const answerInput = document.getElementById('answerInput');
        const submitButton = document.getElementById('submitAnswer');
        
        answerInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.submitAnswer();
            }
        });
        
        submitButton.addEventListener('click', () => {
            this.submitAnswer();
        });

        // Mode buttons
        document.getElementById('radarMode').addEventListener('click', () => {
            this.setGameMode('radar');
        });
        
        document.getElementById('managementMode').addEventListener('click', () => {
            this.setGameMode('management');
        });
        
        document.getElementById('emergencyMode').addEventListener('click', () => {
            this.setGameMode('emergency');
        });

        // Control buttons
        document.getElementById('pauseGame').addEventListener('click', () => {
            this.togglePause();
        });
        
        document.getElementById('restartGame').addEventListener('click', () => {
            this.restartGame();
        });

        // Emergency button
        document.getElementById('emergencyButton').addEventListener('click', () => {
            this.handleEmergency();
        });

        // Play again button
        document.getElementById('playAgain').addEventListener('click', () => {
            this.restartGame();
        });
    }

    initializeGame() {
        // Generate initial aircraft
        for (let i = 0; i < 3; i++) {
            this.spawnAircraft();
        }
        
        // Generate initial schedule
        this.generateSchedule();
        
        this.updateUI();
    }

    gameLoop() {
        if (this.gameState === 'playing') {
            this.update();
            this.render();
        }
        
        requestAnimationFrame(() => this.gameLoop());
    }

    update() {
        const currentTime = Date.now();
        const deltaTime = (currentTime - this.lastUpdate) / 1000;
        this.lastUpdate = currentTime;
        
        this.gameTime = (currentTime - this.startTime) / 1000;
        
        // Update problem timer
        if (this.problemTimerActive) {
            this.problemTimerMs -= (deltaTime * 1000);
            if (this.problemTimerMs <= 0) {
                this.problemTimerMs = 0;
                this.problemTimerActive = false;
                // Time's up -> mark incorrect and move on
                if (this.isBonusActive) {
                    this.showFeedback('⏰ Bonus time\'s up! Better luck next time!', false);
                    setTimeout(() => this.endBonusQuestion(), 2000);
                } else {
                    this.showFeedback('Time\'s up! Let\'s try the next one! ⏰', false);
                    // Remove plane soon
                    setTimeout(() => {
                        if (this.currentAircraft) {
                            this.aircraft = this.aircraft.filter(a => a !== this.currentAircraft);
                            this.currentAircraft = null;
                            this.currentProblem = null;
                        }
                    }, 1500);
                }
            }
        }
        
        // Update aircraft
        this.aircraft.forEach(aircraft => {
            if (!this.freezePlane || aircraft !== this.currentAircraft) {
                aircraft.update(deltaTime);
            }
            
            // Check for obstacle collisions
            if (this.checkObstacleCollision(aircraft)) {
                this.handleObstacleCollision(aircraft);
            }
            
            // Check for emergencies
            this.checkForEmergencies(aircraft);
        });
        
        // Update landing animation
        if (this.landingAircraft) {
            this.landingProgress += deltaTime * 0.5; // 2 seconds to land
            if (this.landingProgress >= 1) {
                this.landingProgress = 1;
                // Landing complete - remove aircraft
                this.aircraft = this.aircraft.filter(a => a !== this.landingAircraft);
                this.landingAircraft = null;
                this.currentAircraft = null;
                this.currentProblem = null;
                this.freezePlane = false;
            }
        }
        
        // Spawn new aircraft (only one at a time)
        if (this.aircraft.length === 0 && currentTime - this.lastAircraftSpawn > this.aircraftSpawnInterval) {
            this.spawnAircraft();
            this.lastAircraftSpawn = currentTime;
        }
        
        // Check for bonus every 5 minutes
        if (!this.isBonusActive && currentTime - this.lastBonusTime > this.bonusInterval) {
            this.startBonusQuestion();
            this.lastBonusTime = currentTime;
        }
        
        // Update runways
        this.updateRunways(deltaTime);
        
        // Update schedule
        this.updateSchedule();
        
        // Remove aircraft that are off-screen or after problem is solved
        this.aircraft = this.aircraft.filter(aircraft => {
            return aircraft.x > -100 && aircraft.x < this.canvas.width + 100 &&
                   aircraft.y > -100 && aircraft.y < this.canvas.height + 100;
        });
        
        // If no aircraft left and problem was solved, prepare for next plane
        if (this.aircraft.length === 0 && this.currentProblem === null) {
            this.currentAircraft = null;
        }
        
        this.updateUI();
    }

    render() {
        // Clear canvas
        this.ctx.fillStyle = '#000011';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw radar grid
        this.drawRadarGrid();
        
        // Draw flight paths
        this.drawFlightPaths();
        
        // Draw aircraft
        this.drawAircraft();
        
        // Draw obstacles
        this.drawObstacles();
        
        // Draw runways
        this.drawRunways();
        
        // Draw compass
        this.drawCompass();
    }

    drawRadarGrid() {
        this.ctx.strokeStyle = 'rgba(0, 255, 0, 0.3)';
        this.ctx.lineWidth = 1;
        
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        // Draw range rings
        for (let i = 1; i <= 4; i++) {
            this.ctx.beginPath();
            this.ctx.arc(centerX, centerY, i * 100, 0, 2 * Math.PI);
            this.ctx.stroke();
        }
        
        // Draw crosshairs
        this.ctx.beginPath();
        this.ctx.moveTo(centerX, 0);
        this.ctx.lineTo(centerX, this.canvas.height);
        this.ctx.moveTo(0, centerY);
        this.ctx.lineTo(this.canvas.width, centerY);
        this.ctx.stroke();
    }

    drawFlightPaths() {
        this.aircraft.forEach(aircraft => {
            if (aircraft.flightPath.length > 1) {
                this.ctx.strokeStyle = aircraft.selected ? '#ffff00' : 'rgba(0, 255, 0, 0.5)';
                this.ctx.lineWidth = 2;
                this.ctx.beginPath();
                
                aircraft.flightPath.forEach((point, index) => {
                    if (index === 0) {
                        this.ctx.moveTo(point.x, point.y);
                    } else {
                        this.ctx.lineTo(point.x, point.y);
                    }
                });
                
                this.ctx.stroke();
            }
        });
    }

    drawAircraft() {
        this.aircraft.forEach(aircraft => {
            let x = aircraft.x;
            let y = aircraft.y;
            
            // If this aircraft is landing, animate it to the runway
            if (aircraft === this.landingAircraft) {
                const assignedRunway = this.getAssignedRunway(aircraft);
                if (assignedRunway) {
                    const runwayX = assignedRunway === '09L' ? 150 : this.canvas.width - 150;
                    const runwayY = this.canvas.height / 2;
                    
                    // Interpolate position
                    x = aircraft.x + (runwayX - aircraft.x) * this.landingProgress;
                    y = aircraft.y + (runwayY - aircraft.y) * this.landingProgress;
                    
                    // Lower altitude during landing
                    aircraft.altitude = 35000 * (1 - this.landingProgress);
                }
            }
            
            // Determine color based on status
            let color = '#00ff00';
            if (aircraft.selected) color = '#ffff00';
            if (aircraft.emergency) color = '#ff0000';
            if (aircraft.isLowFuel()) color = '#ff8800';
            if (aircraft === this.landingAircraft) color = '#00ffff'; // Cyan for landing
            
            // Draw aircraft blip
            this.ctx.fillStyle = color;
            this.ctx.beginPath();
            this.ctx.arc(x, y, 4, 0, 2 * Math.PI);
            this.ctx.fill();
            
            // Draw aircraft label
            this.ctx.fillStyle = color;
            this.ctx.font = '12px Courier New';
            this.ctx.fillText(aircraft.callsign, x + 8, y - 8);
            
            // Draw altitude
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = '10px Courier New';
            this.ctx.fillText(Math.floor(aircraft.altitude / 1000) + 'K', x + 8, y + 4);
            
            // Draw speed
            this.ctx.fillText(aircraft.speed.toFixed(0), x + 8, y + 16);
            
            // Draw heading indicator
            const radians = (aircraft.heading * Math.PI) / 180;
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(x, y);
            this.ctx.lineTo(x + Math.cos(radians) * 15, y + Math.sin(radians) * 15);
            this.ctx.stroke();
            
            // Draw landing trail if landing
            if (aircraft === this.landingAircraft) {
                this.ctx.strokeStyle = 'rgba(0, 255, 255, 0.5)';
                this.ctx.lineWidth = 3;
                this.ctx.setLineDash([5, 5]);
                this.ctx.beginPath();
                this.ctx.moveTo(aircraft.x, aircraft.y);
                this.ctx.lineTo(x, y);
                this.ctx.stroke();
                this.ctx.setLineDash([]);
            }
        });
    }

    drawRunways() {
        const runwayLength = 200;
        const runwayWidth = 20;
        
        // Runway 09L (facing 90 degrees)
        this.ctx.fillStyle = this.runways['09L'].available ? '#00ff00' : '#ff0000';
        this.ctx.fillRect(50, this.canvas.height / 2 - runwayWidth / 2, runwayLength, runwayWidth);
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '14px Courier New';
        this.ctx.fillText('Runway 1', 60, this.canvas.height / 2 - 5);
        this.ctx.fillText('90°', 60, this.canvas.height / 2 + 15);
        
        // Draw runway direction arrow
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(250, this.canvas.height / 2);
        this.ctx.lineTo(270, this.canvas.height / 2);
        this.ctx.stroke();
        
        // Runway 27R (facing 270 degrees)
        this.ctx.fillStyle = this.runways['27R'].available ? '#00ff00' : '#ff0000';
        this.ctx.fillRect(this.canvas.width - runwayLength - 50, this.canvas.height / 2 - runwayWidth / 2, runwayLength, runwayWidth);
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '14px Courier New';
        this.ctx.fillText('Runway 2', this.canvas.width - runwayLength - 40, this.canvas.height / 2 - 5);
        this.ctx.fillText('270°', this.canvas.width - runwayLength - 40, this.canvas.height / 2 + 15);
        
        // Draw runway direction arrow
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(this.canvas.width - runwayLength - 50, this.canvas.height / 2);
        this.ctx.lineTo(this.canvas.width - runwayLength - 70, this.canvas.height / 2);
        this.ctx.stroke();
    }

    generateObstacles() {
        const obstacles = [];
        
        // Fixed map layout - create a consistent, kid-friendly map
        const mapWidth = this.canvas.width;
        const mapHeight = this.canvas.height;

        // Define runway rectangles to avoid (match drawRunways geometry)
        const runwayLength = 200;
        const runwayWidth = 20;
        const runwayLeft = { x: 50, y: mapHeight / 2 - runwayWidth / 2, w: runwayLength, h: runwayWidth };
        const runwayRight = { x: mapWidth - runwayLength - 50, y: mapHeight / 2 - runwayWidth / 2, w: runwayLength, h: runwayWidth };
        const runwayPadding = 60; // safety padding around runways

        const expandRect = (r, pad) => ({ x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 });
        const leftSafe = expandRect(runwayLeft, runwayPadding);
        const rightSafe = expandRect(runwayRight, runwayPadding);

        const intersects = (cx, cy, radius, rect) => {
            // circle-rect intersection
            const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
            const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
            const dx = cx - nearestX;
            const dy = cy - nearestY;
            return (dx * dx + dy * dy) <= radius * radius;
        };

        const placeSafeCircle = (proposed, fallback) => {
            // if proposed overlaps any runway safe rect, use fallback
            const { x, y, radius } = proposed;
            if (intersects(x, y, radius, leftSafe) || intersects(x, y, radius, rightSafe)) {
                return fallback;
            }
            return proposed;
        };
        
        // Mountains in fixed positions (away from runways)
        obstacles.push({
            type: 'mountain',
            x: mapWidth * 0.2,
            y: mapHeight * 0.3,
            radius: 50,
            height: 12000,
            name: 'North Peak'
        });
        
        obstacles.push({
            type: 'mountain',
            x: mapWidth * 0.7,
            y: mapHeight * 0.2,
            radius: 45,
            height: 15000,
            name: 'East Ridge'
        });
        
        obstacles.push({
            type: 'mountain',
            x: mapWidth * 0.5,
            y: mapHeight * 0.7,
            radius: 40,
            height: 10000,
            name: 'South Hill'
        });
        
        // No-fly zones in fixed positions (ensure not on runways)
        const proposedNFZ1 = { type: 'no_fly_zone', x: mapWidth * 0.3, y: mapHeight * 0.6, radius: 80, reason: 'Military Airspace', name: 'Military Zone' };
        const fallbackNFZ1 = { type: 'no_fly_zone', x: mapWidth * 0.3, y: mapHeight * 0.35, radius: 80, reason: 'Military Airspace', name: 'Military Zone' };
        obstacles.push(placeSafeCircle(proposedNFZ1, fallbackNFZ1));
        
        const proposedNFZ2 = { type: 'no_fly_zone', x: mapWidth * 0.8, y: mapHeight * 0.5, radius: 70, reason: 'Restricted Area', name: 'Restricted Zone' };
        const fallbackNFZ2 = { type: 'no_fly_zone', x: mapWidth * 0.8, y: mapHeight * 0.25, radius: 70, reason: 'Restricted Area', name: 'Restricted Zone' };
        obstacles.push(placeSafeCircle(proposedNFZ2, fallbackNFZ2));
        
        // Add some geometric landmarks for geometry questions
        obstacles.push({
            type: 'landmark',
            x: mapWidth * 0.1,
            y: mapHeight * 0.1,
            radius: 20,
            name: 'Tower A',
            shape: 'circle'
        });
        
        obstacles.push({
            type: 'landmark',
            x: mapWidth * 0.9,
            y: mapHeight * 0.1,
            radius: 20,
            name: 'Tower B',
            shape: 'circle'
        });
        
        obstacles.push({
            type: 'landmark',
            x: mapWidth * 0.1,
            y: mapHeight * 0.9,
            radius: 20,
            name: 'Tower C',
            shape: 'circle'
        });
        
        obstacles.push({
            type: 'landmark',
            x: mapWidth * 0.9,
            y: mapHeight * 0.9,
            radius: 20,
            name: 'Tower D',
            shape: 'circle'
        });
        
        return obstacles;
    }

    drawObstacles() {
        this.obstacles.forEach(obstacle => {
            if (obstacle.type === 'mountain') {
                // Draw mountain
                this.ctx.fillStyle = 'rgba(100, 100, 100, 0.6)';
                this.ctx.strokeStyle = 'rgba(150, 150, 150, 0.8)';
                this.ctx.lineWidth = 2;
                
                this.ctx.beginPath();
                this.ctx.arc(obstacle.x, obstacle.y, obstacle.radius, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.stroke();
                
                // Draw mountain peak
                this.ctx.fillStyle = 'rgba(200, 200, 200, 0.8)';
                this.ctx.beginPath();
                this.ctx.arc(obstacle.x, obstacle.y, obstacle.radius * 0.3, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Draw mountain label
                this.ctx.fillStyle = '#ffaa00';
                this.ctx.font = '10px Courier New';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(obstacle.name, obstacle.x, obstacle.y - obstacle.radius - 5);
                this.ctx.fillText(`${Math.round(obstacle.height / 1000)}K ft`, obstacle.x, obstacle.y + 5);
                this.ctx.textAlign = 'left';
                
            } else if (obstacle.type === 'no_fly_zone') {
                // Draw no-fly zone
                this.ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
                this.ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
                this.ctx.lineWidth = 3;
                this.ctx.setLineDash([5, 5]);
                
                this.ctx.beginPath();
                this.ctx.arc(obstacle.x, obstacle.y, obstacle.radius, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.stroke();
                this.ctx.setLineDash([]);
                
                // Draw no-fly zone label
                this.ctx.fillStyle = '#ff0000';
                this.ctx.font = '10px Courier New';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(obstacle.name, obstacle.x, obstacle.y - obstacle.radius - 5);
                this.ctx.fillText(obstacle.reason, obstacle.x, obstacle.y + 5);
                this.ctx.textAlign = 'left';
                
            } else if (obstacle.type === 'landmark') {
                // Draw landmark tower
                this.ctx.fillStyle = 'rgba(0, 255, 255, 0.8)';
                this.ctx.strokeStyle = 'rgba(0, 200, 200, 1)';
                this.ctx.lineWidth = 2;
                
                this.ctx.beginPath();
                this.ctx.arc(obstacle.x, obstacle.y, obstacle.radius, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.stroke();
                
                // Draw tower label
                this.ctx.fillStyle = '#00ffff';
                this.ctx.font = '10px Courier New';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(obstacle.name, obstacle.x, obstacle.y - obstacle.radius - 5);
                this.ctx.textAlign = 'left';
            }
        });
    }

    checkObstacleCollision(aircraft) {
        return this.obstacles.some(obstacle => {
            const distance = Math.sqrt(
                Math.pow(aircraft.x - obstacle.x, 2) + 
                Math.pow(aircraft.y - obstacle.y, 2)
            );
            
            if (obstacle.type === 'mountain') {
                // Check if aircraft is too low for mountain
                return distance < obstacle.radius && aircraft.altitude < obstacle.height;
            } else if (obstacle.type === 'no_fly_zone') {
                // Check if aircraft is in no-fly zone
                return distance < obstacle.radius;
            }
            
            return false;
        });
    }

    drawCompass() {
        const centerX = this.canvas.width - 50;
        const centerY = 50;
        const radius = 25;
        
        this.ctx.strokeStyle = '#00ff00';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        this.ctx.stroke();
        
        // Draw cardinal directions
        this.ctx.fillStyle = '#00ff00';
        this.ctx.font = '10px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('N', centerX, centerY - radius - 5);
        this.ctx.fillText('E', centerX + radius + 5, centerY + 3);
        this.ctx.fillText('S', centerX, centerY + radius + 10);
        this.ctx.fillText('W', centerX - radius - 5, centerY + 3);
        this.ctx.textAlign = 'left';
    }

    selectAircraftAt(x, y) {
        // Convert screen coordinates to canvas coordinates
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        const canvasX = (x - rect.left) * scaleX;
        const canvasY = (y - rect.top) * scaleY;
        
        let closestAircraft = null;
        let closestDistance = Infinity;
        
        this.aircraft.forEach(aircraft => {
            const distance = Math.sqrt((aircraft.x - canvasX) ** 2 + (aircraft.y - canvasY) ** 2);
            if (distance < 20 && distance < closestDistance) {
                closestDistance = distance;
                closestAircraft = aircraft;
            }
        });
        
        if (closestAircraft) {
            this.selectAircraft(closestAircraft);
        }
    }

    selectAircraft(aircraft) {
        // Deselect previous aircraft
        if (this.selectedAircraft) {
            this.selectedAircraft.selected = false;
        }
        
        // Select new aircraft
        this.selectedAircraft = aircraft;
        aircraft.selected = true;
        
        // Generate math problem
        this.generateProblemForAircraft(aircraft);
        
        this.updateUI();
    }

    generateProblemForAircraft(aircraft) {
        const emergencyType = aircraft.emergency ? EmergencyTypes[aircraft.emergency] : null;
        
        // Generate only the three allowed question types
        const problemType = Math.random();
        if (problemType < 0.33) { // 33% chance for navigation (facing) problems
            this.currentProblem = this.generateNavigationProblem(aircraft);
        } else if (problemType < 0.66) { // 33% chance for geometry problems
            this.currentProblem = this.mathGenerator.generateProblem(aircraft, emergencyType);
        } else { // 34% chance for time problems
            this.currentProblem = this.mathGenerator.generateProblem(aircraft, emergencyType);
        }
        
        // Start timer (kid-friendly: 20 seconds)
        this.problemTimerMs = 20000;
        this.problemTimerActive = true;
        this.freezePlane = true;
        
        document.getElementById('problemText').textContent = this.currentProblem.question;
        
        // Show multiple choice options
        this.displayMultipleChoiceOptions();
        
        // Show calculator for geometry questions
        if (this.currentProblem.type === 'geometry') {
            document.getElementById('calculator').style.display = 'block';
        } else {
            document.getElementById('calculator').style.display = 'none';
        }
        
        document.getElementById('feedback').textContent = '';
        document.getElementById('feedback').className = '';
    }

    generateNavigationProblem(aircraft) {
        // Use actual runway headings
        const runwayHeadings = [90, 270]; // Runway 1 and Runway 2
        const runwayHeading = runwayHeadings[Math.floor(Math.random() * runwayHeadings.length)];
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

    displayMultipleChoiceOptions() {
        const optionsContainer = document.getElementById('answerOptions');
        const answerInput = document.getElementById('answerInput');
        const submitButton = document.getElementById('submitAnswer');
        
        // Clear previous options
        optionsContainer.innerHTML = '';
        
        if (this.currentProblem.options) {
            // Show multiple choice
            optionsContainer.style.display = 'block';
            answerInput.style.display = 'none';
            submitButton.style.display = 'none';
            
            this.currentProblem.options.forEach((option, index) => {
                const optionElement = document.createElement('div');
                optionElement.className = 'answer-option';
                optionElement.textContent = option;
                optionElement.dataset.value = option;
                
                optionElement.addEventListener('click', () => {
                    this.selectAnswer(optionElement);
                });
                
                optionsContainer.appendChild(optionElement);
            });
        } else {
            // Show text input (fallback)
            optionsContainer.style.display = 'none';
            answerInput.style.display = 'block';
            submitButton.style.display = 'block';
            answerInput.disabled = false;
            answerInput.value = '';
            submitButton.disabled = false;
            answerInput.focus();
        }
    }

    selectAnswer(optionElement) {
        // Remove previous selection
        document.querySelectorAll('.answer-option').forEach(opt => {
            opt.classList.remove('selected');
        });
        
        // Select current option
        optionElement.classList.add('selected');
        
        // Get the answer value
        let userAnswer;
        if (this.currentProblem && this.currentProblem.type === 'flight_ordering') {
            // For flight ordering, use the flight code directly
            userAnswer = optionElement.dataset.value;
        } else {
            // For numeric answers, parse the value
            userAnswer = parseFloat(optionElement.dataset.value);
        }
        
        // Auto-submit after selection
        setTimeout(() => {
            this.submitAnswer(userAnswer);
        }, 500);
    }

    submitAnswer(userAnswer = null) {
        if (!this.currentProblem) return;
        
        if (userAnswer === null) {
            userAnswer = parseFloat(document.getElementById('answerInput').value);
            if (isNaN(userAnswer)) {
                this.showFeedback('Please enter a valid number', false);
                return;
            }
        }
        
        const result = this.mathGenerator.checkAnswer(this.currentProblem, userAnswer);
        
        // Stop timer and unfreeze after resolution begins
        this.problemTimerActive = false;
        
        // Show visual feedback on options
        if (this.currentProblem.options) {
            document.querySelectorAll('.answer-option').forEach(option => {
                const value = parseFloat(option.dataset.value);
                if (value === this.currentProblem.answer) {
                    option.classList.add('correct');
                } else if (value === userAnswer && !result.correct) {
                    option.classList.add('incorrect');
                }
            });
        }
        
        if (result.correct) {
            this.score += this.calculateScore(result);
            const encouragingMessages = [
                'Awesome! You\'re a math whiz! 🌟',
                'Fantastic! You helped the plane! ✈️',
                'Great job! You\'re getting the hang of this! 🎉',
                'Excellent! You solved it perfectly! 🎯',
                'Wonderful! You\'re a great air traffic controller! 🛩️',
                'Amazing! You made the plane happy! 😊',
                'Superb! You\'re learning so much! 📚',
                'Outstanding! You\'re doing great! 🏆'
            ];
            const randomMessage = encouragingMessages[Math.floor(Math.random() * encouragingMessages.length)];
            
            if (this.isBonusActive) {
                this.showFeedback('🎉 BONUS CORRECT! +500 points! ' + result.explanation, true);
                this.score += 500; // Extra bonus points
                setTimeout(() => this.endBonusQuestion(), 2000);
            } else {
                this.showFeedback(randomMessage + ' ' + result.explanation + ' ✈️ Landing approved!', true);
                // Handle aircraft based on problem type
                this.handleCorrectAnswer();
                // Start landing animation
                this.startLanding(this.selectedAircraft);
            }
        } else {
            const helpfulMessages = [
                'Not quite, but keep trying! You\'re learning! 💪',
                'Close! The correct answer is ' + result.correctAnswer + '. ' + result.explanation + ' 🌟',
                'Good try! Here\'s the right answer: ' + result.correctAnswer + '. ' + result.explanation + ' ✨',
                'Almost there! The answer is ' + result.correctAnswer + '. ' + result.explanation + ' 🎯',
                'Nice effort! Let\'s see: ' + result.correctAnswer + '. ' + result.explanation + ' 📚'
            ];
            const randomMessage = helpfulMessages[Math.floor(Math.random() * helpfulMessages.length)];
            
            if (this.isBonusActive) {
                this.showFeedback('❌ Bonus missed! The correct answer was ' + result.correctAnswer + '. ' + result.explanation, false);
                setTimeout(() => this.endBonusQuestion(), 2000);
            } else {
                this.showFeedback(randomMessage, false);
            }
        }
        
        // Disable input
        document.getElementById('answerInput').disabled = true;
        document.getElementById('submitAnswer').disabled = true;
        
        // Disable option clicks
        document.querySelectorAll('.answer-option').forEach(option => {
            option.style.pointerEvents = 'none';
        });
        
        // Remove the aircraft after a short delay (unless bonus started)
        setTimeout(() => {
            if (this.currentAircraft) {
                this.aircraft = this.aircraft.filter(a => a !== this.currentAircraft);
                this.currentAircraft = null;
            }
            this.currentProblem = null;
            this.freezePlane = false;
        }, 2000); // 2 second delay to show feedback
    }

    calculateScore(result) {
        let baseScore = 100;
        
        // Bonus for emergency problems
        if (this.currentProblem.difficulty === 'emergency') {
            baseScore *= 2;
        }
        
        // Bonus for accuracy
        if (result.difference === 0) {
            baseScore *= 1.5;
        }
        
        return Math.floor(baseScore);
    }

    showFeedback(message, isCorrect) {
        const feedback = document.getElementById('feedback');
        feedback.textContent = message;
        feedback.className = isCorrect ? 'feedback-correct' : 'feedback-incorrect';
    }

    handleCorrectAnswer() {
        if (!this.selectedAircraft) return;
        
        const aircraft = this.selectedAircraft;
        
        // Handle different problem types
        switch (this.currentProblem.type) {
            case 'fuel_calculation':
                if (aircraft.emergency === 'LOW_FUEL') {
                    aircraft.clearEmergency();
                    this.showFeedback('Emergency resolved! Aircraft diverted to nearest airport.', true);
                }
                break;
                
            case 'runway_calculation':
                if (aircraft.emergency === 'ENGINE_FAILURE') {
                    aircraft.clearEmergency();
                    this.assignRunway(aircraft);
                    this.showFeedback('Emergency landing approved! Runway assigned.', true);
                }
                break;
                
            case 'time_calculation':
                if (aircraft.emergency === 'MEDICAL_EMERGENCY') {
                    aircraft.clearEmergency();
                    this.assignRunway(aircraft);
                    this.showFeedback('Medical emergency handled! Priority landing granted.', true);
                }
                break;
        }
    }

    spawnAircraft() {
        const aircraft = AircraftGenerator.generateRandomAircraft();
        this.aircraft.push(aircraft);
        this.currentAircraft = aircraft;
        
        // Automatically select the plane and generate a problem
        this.selectAircraft(aircraft);
        
        // Randomly assign some aircraft to schedule
        if (Math.random() < 0.3) {
            if (Math.random() < 0.5) {
                this.schedule.departures.push(aircraft);
            } else {
                this.schedule.arrivals.push(aircraft);
            }
        }
    }

    handleObstacleCollision(aircraft) {
        const obstacle = this.obstacles.find(obs => {
            const distance = Math.sqrt(
                Math.pow(aircraft.x - obs.x, 2) + 
                Math.pow(aircraft.y - obs.y, 2)
            );
            
            if (obs.type === 'mountain') {
                return distance < obs.radius && aircraft.altitude < obs.height;
            } else if (obs.type === 'no_fly_zone') {
                return distance < obs.radius;
            }
            return false;
        });
        
        if (obstacle) {
            if (obstacle.type === 'mountain') {
                // Mountain collision - immediate emergency
                aircraft.setEmergency('ENGINE_FAILURE');
                this.emergencies.push({
                    aircraft: aircraft,
                    type: 'ENGINE_FAILURE',
                    time: Date.now(),
                    reason: `Mountain collision - ${obstacle.name}`
                });
                this.showFeedback(`CRITICAL: ${aircraft.callsign} collided with ${obstacle.name}!`, false);
            } else if (obstacle.type === 'no_fly_zone') {
                // No-fly zone violation - penalty
                this.score = Math.max(0, this.score - 200);
                this.showFeedback(`VIOLATION: ${aircraft.callsign} entered ${obstacle.name}! -200 points`, false);
                
                // Force aircraft to change course
                aircraft.heading = (aircraft.heading + 180) % 360;
            }
        }
    }

    checkForEmergencies(aircraft) {
        // Low fuel emergency
        if (aircraft.isLowFuel() && !aircraft.emergency) {
            aircraft.setEmergency('LOW_FUEL');
            this.emergencies.push({
                aircraft: aircraft,
                type: 'LOW_FUEL',
                time: Date.now()
            });
        }
        
        // Random emergency (very low probability)
        if (Math.random() < 0.0001 && !aircraft.emergency) {
            const emergencyTypes = Object.keys(EmergencyTypes);
            const emergencyType = emergencyTypes[Math.floor(Math.random() * emergencyTypes.length)];
            aircraft.setEmergency(emergencyType);
            this.emergencies.push({
                aircraft: aircraft,
                type: emergencyType,
                time: Date.now()
            });
        }
    }

    assignRunway(aircraft) {
        // Find available runway
        for (const runwayId in this.runways) {
            if (this.runways[runwayId].available) {
                this.runways[runwayId].available = false;
                this.runways[runwayId].aircraft = aircraft;
                this.runways[runwayId].timeRemaining = 300; // 5 minutes
                aircraft.runwayAssignment = runwayId;
                break;
            }
        }
    }

    getAssignedRunway(aircraft) {
        return aircraft.runwayAssignment;
    }

    startLanding(aircraft) {
        if (!aircraft) return;
        
        // Assign a runway
        this.assignRunway(aircraft);
        
        // Start landing animation
        this.landingAircraft = aircraft;
        this.landingProgress = 0;
        this.freezePlane = true;
        
        // Clear the problem and stop timer during landing
        this.currentProblem = null;
        this.problemTimerActive = false;
    }

    startBonusQuestion() {
        // Clear any current aircraft and problem
        this.aircraft = [];
        this.currentAircraft = null;
        this.currentProblem = null;
        this.freezePlane = true;
        this.isBonusActive = true;
        
        // Generate bonus flight ordering question
        this.currentProblem = this.mathGenerator.generateFlightOrderingProblem(null);
        
        // Set 1-minute timer for bonus
        this.problemTimerMs = 60000; // 1 minute
        this.problemTimerActive = true;
        
        document.getElementById('problemText').textContent = this.currentProblem.question;
        this.displayMultipleChoiceOptions();
        document.getElementById('feedback').textContent = '';
        document.getElementById('feedback').className = '';
        
        // Show bonus indicator
        this.showFeedback('🎉 BONUS ROUND! 1 minute timer! 🎉', true);
    }

    endBonusQuestion() {
        this.isBonusActive = false;
        this.freezePlane = false;
        this.problemTimerActive = false;
        this.currentProblem = null;
        
        // Clear feedback after bonus
        setTimeout(() => {
            document.getElementById('feedback').textContent = '';
            document.getElementById('feedback').className = '';
        }, 3000);
    }

    updateRunways(deltaTime) {
        for (const runwayId in this.runways) {
            if (!this.runways[runwayId].available) {
                this.runways[runwayId].timeRemaining -= deltaTime;
                if (this.runways[runwayId].timeRemaining <= 0) {
                    this.runways[runwayId].available = true;
                    this.runways[runwayId].aircraft = null;
                }
            }
        }
    }

    generateSchedule() {
        // Generate departure schedule
        for (let i = 0; i < 5; i++) {
            const aircraft = AircraftGenerator.generateDepartureAircraft();
            this.schedule.departures.push(aircraft);
        }
        
        // Generate arrival schedule
        for (let i = 0; i < 5; i++) {
            const aircraft = AircraftGenerator.generateArrivalAircraft();
            this.schedule.arrivals.push(aircraft);
        }
        
        // Sort by time
        this.schedule.departures.sort((a, b) => a.departureTime - b.departureTime);
        this.schedule.arrivals.sort((a, b) => a.arrivalTime - b.arrivalTime);
    }

    updateSchedule() {
        const currentTime = Date.now();
        
        // Update next departure
        const nextDeparture = this.schedule.departures.find(a => a.departureTime > currentTime);
        if (nextDeparture) {
            const timeUntilDeparture = Math.floor((nextDeparture.departureTime - currentTime) / 1000 / 60);
            document.getElementById('nextDeparture').textContent = 
                `${nextDeparture.callsign} in ${timeUntilDeparture} min`;
        }
        
        // Update next arrival
        const nextArrival = this.schedule.arrivals.find(a => a.arrivalTime > currentTime);
        if (nextArrival) {
            const timeUntilArrival = Math.floor((nextArrival.arrivalTime - currentTime) / 1000 / 60);
            document.getElementById('nextArrival').textContent = 
                `${nextArrival.callsign} in ${timeUntilArrival} min`;
        }
    }

    setGameMode(mode) {
        this.gameMode = mode;
        
        // Update button states
        document.querySelectorAll('.modeButton').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(mode + 'Mode').classList.add('active');
        
        this.updateUI();
    }

    togglePause() {
        this.gameState = this.gameState === 'playing' ? 'paused' : 'playing';
        document.getElementById('pauseGame').textContent = 
            this.gameState === 'playing' ? 'Pause' : 'Resume';
    }

    restartGame() {
        this.aircraft = [];
        this.selectedAircraft = null;
        this.currentProblem = null;
        this.emergencies = [];
        this.score = 0;
        this.level = 1;
        this.gameTime = 0;
        this.startTime = Date.now();
        this.lastAircraftSpawn = 0;
        this.gameState = 'playing';
        
        // Reset runways
        for (const runwayId in this.runways) {
            this.runways[runwayId].available = true;
            this.runways[runwayId].aircraft = null;
            this.runways[runwayId].timeRemaining = 0;
        }
        
        // Reset schedule
        this.schedule = { departures: [], arrivals: [] };
        
        // Regenerate obstacles
        this.obstacles = this.generateObstacles();
        
        this.initializeGame();
        this.updateUI();
        
        // Hide game over modal
        document.getElementById('gameOverModal').style.display = 'none';
    }

    handleEmergency() {
        if (this.emergencies.length === 0) return;
        
        const emergency = this.emergencies[0];
        this.selectAircraft(emergency.aircraft);
        this.emergencies.shift();
        
        document.getElementById('emergencyButton').style.display = 'none';
    }

    updateUI() {
        // Update stats
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('gameTime').textContent = this.formatTime(this.gameTime);
        document.getElementById('aircraftCount').textContent = this.aircraft.length;
        
        // Update problem timer UI
        const timerEl = document.getElementById('problemTimer');
        if (timerEl) {
            if (this.problemTimerActive) {
                const seconds = Math.ceil(this.problemTimerMs / 1000);
                timerEl.textContent = `Time: ${seconds}s`;
            } else {
                timerEl.textContent = this.currentProblem ? 'Time: --' : 'Time: --';
            }
        }
        
        // Update selected aircraft info
        if (this.selectedAircraft) {
            const info = this.selectedAircraft.getDisplayInfo();
            document.getElementById('callsign').textContent = info.callsign;
            document.getElementById('aircraftType').textContent = info.type;
            document.getElementById('altitude').textContent = info.altitude;
            document.getElementById('speed').textContent = info.speed;
            document.getElementById('heading').textContent = info.heading;
            document.getElementById('fuel').textContent = info.fuel;
        } else {
            document.getElementById('callsign').textContent = '-';
            document.getElementById('aircraftType').textContent = '-';
            document.getElementById('altitude').textContent = '-';
            document.getElementById('speed').textContent = '-';
            document.getElementById('heading').textContent = '-';
            document.getElementById('fuel').textContent = '-';
        }
        
        // Update emergency panel
        if (this.emergencies.length > 0) {
            const emergency = this.emergencies[0];
            document.getElementById('emergencyText').textContent = 
                `${emergency.aircraft.callsign}: ${EmergencyTypes[emergency.type].name}`;
            document.getElementById('emergencyButton').style.display = 'block';
        } else {
            document.getElementById('emergencyText').textContent = 'No emergencies';
            document.getElementById('emergencyButton').style.display = 'none';
        }
        
        // Update runway status
        const runway09LStatus = this.runways['09L'].available ? 'Available' : 
            (this.landingAircraft && this.landingAircraft.runwayAssignment === '09L') ? 'Landing!' : 'Busy';
        document.getElementById('runway09L').textContent = runway09LStatus;
        document.getElementById('runway09L').className = 
            this.runways['09L'].available ? 'runway-available' : 'runway-busy';
            
        const runway27RStatus = this.runways['27R'].available ? 'Available' : 
            (this.landingAircraft && this.landingAircraft.runwayAssignment === '27R') ? 'Landing!' : 'Busy';
        document.getElementById('runway27R').textContent = runway27RStatus;
        document.getElementById('runway27R').className = 
            this.runways['27R'].available ? 'runway-available' : 'runway-busy';
    }

    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    gameOver() {
        this.gameState = 'gameOver';
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalLevel').textContent = this.level;
        document.getElementById('finalTime').textContent = this.formatTime(this.gameTime);
        document.getElementById('gameOverModal').style.display = 'flex';
    }

}

// Basic Calculator
class Calculator {
    constructor() {
        this.display = '0';
        this.previousValue = null;
        this.operator = null;
        this.waitingForOperand = false;
        this.updateDisplay();
    }

    updateDisplay() {
        document.getElementById('calcDisplay').textContent = this.display;
    }

    input(value) {
        if (value === '.' && this.display.includes('.')) {
            return; // Don't allow multiple decimal points
        }

        if (this.waitingForOperand) {
            this.display = value;
            this.waitingForOperand = false;
        } else {
            this.display = this.display === '0' ? value : this.display + value;
        }
        this.updateDisplay();
    }

    clear() {
        this.display = '0';
        this.previousValue = null;
        this.operator = null;
        this.waitingForOperand = false;
        this.updateDisplay();
    }

    backspace() {
        if (this.display.length > 1) {
            this.display = this.display.slice(0, -1);
        } else {
            this.display = '0';
        }
        this.updateDisplay();
    }

    setOperator(nextOperator) {
        const inputValue = parseFloat(this.display);

        if (this.previousValue === null) {
            this.previousValue = inputValue;
        } else if (this.operator) {
            const currentValue = this.previousValue || 0;
            const newValue = this.calculate(currentValue, inputValue, this.operator);

            this.display = String(newValue);
            this.previousValue = newValue;
        }

        this.waitingForOperand = true;
        this.operator = nextOperator;
        this.updateDisplay();
    }

    calculate(firstValue, secondValue, operator) {
        switch (operator) {
            case '+':
                return firstValue + secondValue;
            case '-':
                return firstValue - secondValue;
            case '*':
                return firstValue * secondValue;
            case '/':
                return secondValue !== 0 ? firstValue / secondValue : 0;
            default:
                return secondValue;
        }
    }

    equals() {
        const inputValue = parseFloat(this.display);

        if (this.previousValue !== null && this.operator) {
            const newValue = this.calculate(this.previousValue, inputValue, this.operator);
            this.display = String(newValue);
            this.previousValue = null;
            this.operator = null;
            this.waitingForOperand = true;
        }
        this.updateDisplay();
    }

    useResult() {
        const result = parseFloat(this.display);
        if (window.gameEngine && window.gameEngine.currentProblem) {
            window.gameEngine.submitAnswer(result);
        }
    }
}

// Initialize calculator when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.calculator = new Calculator();
});
