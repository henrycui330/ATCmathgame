// Main ATC Math Game Application
class ATCGame {
    constructor() {
        this.gameEngine = null;
        this.settings = {
            difficulty: 'normal',
            aircraftSpawnRate: 10000,
            emergencyFrequency: 0.0001,
            soundEnabled: true,
            theme: 'dark'
        };
        
        this.initializeGame();
    }

    initializeGame() {
        // Load settings from localStorage
        this.loadSettings();
        
        // Initialize game engine
        this.gameEngine = new GameEngine();
        
        // Setup additional event listeners
        this.setupGlobalEventListeners();
        
        // Apply settings
        this.applySettings();
        
        console.log('ATC Math Game initialized successfully!');
    }

    setupGlobalEventListeners() {
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.gameEngine.togglePause();
            } else if (e.key === 'r' || e.key === 'R') {
                if (e.ctrlKey) {
                    e.preventDefault();
                    this.gameEngine.restartGame();
                }
            } else if (e.key === 'Enter' && this.gameEngine.currentProblem) {
                this.gameEngine.submitAnswer();
            }
        });

        // Window resize
        window.addEventListener('resize', () => {
            this.handleResize();
        });

        // Before unload (save settings)
        window.addEventListener('beforeunload', () => {
            this.saveSettings();
        });
    }

    handleResize() {
        // Adjust canvas size if needed
        const canvas = document.getElementById('radarCanvas');
        const container = document.getElementById('radarScreen');
        
        if (container && canvas) {
            const rect = container.getBoundingClientRect();
            canvas.width = rect.width;
            canvas.height = rect.height;
        }
    }

    loadSettings() {
        const savedSettings = localStorage.getItem('atcGameSettings');
        if (savedSettings) {
            this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
        }
    }

    saveSettings() {
        localStorage.setItem('atcGameSettings', JSON.stringify(this.settings));
    }

    applySettings() {
        // Apply difficulty settings
        if (this.settings.difficulty === 'easy') {
            this.gameEngine.aircraftSpawnInterval = 15000;
            this.gameEngine.emergencyFrequency = 0.00005;
        } else if (this.settings.difficulty === 'hard') {
            this.gameEngine.aircraftSpawnInterval = 5000;
            this.gameEngine.emergencyFrequency = 0.0002;
        }

        // Apply theme
        if (this.settings.theme === 'light') {
            document.body.classList.add('light-theme');
        } else {
            document.body.classList.remove('light-theme');
        }
    }

    // Public methods for external access
    getGameEngine() {
        return this.gameEngine;
    }

    getSettings() {
        return this.settings;
    }

    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        this.applySettings();
        this.saveSettings();
    }
}

// Game Statistics Tracker
class GameStatistics {
    constructor() {
        this.stats = {
            totalGamesPlayed: 0,
            totalScore: 0,
            totalTimePlayed: 0,
            problemsSolved: 0,
            problemsCorrect: 0,
            emergenciesHandled: 0,
            aircraftManaged: 0,
            bestScore: 0,
            bestLevel: 0,
            longestGame: 0
        };
        
        this.loadStats();
    }

    loadStats() {
        const savedStats = localStorage.getItem('atcGameStats');
        if (savedStats) {
            this.stats = { ...this.stats, ...JSON.parse(savedStats) };
        }
    }

    saveStats() {
        localStorage.setItem('atcGameStats', JSON.stringify(this.stats));
    }

    recordGameEnd(score, level, timePlayed) {
        this.stats.totalGamesPlayed++;
        this.stats.totalScore += score;
        this.stats.totalTimePlayed += timePlayed;
        
        if (score > this.stats.bestScore) {
            this.stats.bestScore = score;
        }
        
        if (level > this.stats.bestLevel) {
            this.stats.bestLevel = level;
        }
        
        if (timePlayed > this.stats.longestGame) {
            this.stats.longestGame = timePlayed;
        }
        
        this.saveStats();
    }

    recordProblemSolved(correct) {
        this.stats.problemsSolved++;
        if (correct) {
            this.stats.problemsCorrect++;
        }
        this.saveStats();
    }

    recordEmergencyHandled() {
        this.stats.emergenciesHandled++;
        this.saveStats();
    }

    recordAircraftManaged() {
        this.stats.aircraftManaged++;
        this.saveStats();
    }

    getStats() {
        return this.stats;
    }

    getAccuracy() {
        if (this.stats.problemsSolved === 0) return 0;
        return (this.stats.problemsCorrect / this.stats.problemsSolved) * 100;
    }

    getAverageScore() {
        if (this.stats.totalGamesPlayed === 0) return 0;
        return this.stats.totalScore / this.stats.totalGamesPlayed;
    }
}

// Sound Manager
class SoundManager {
    constructor() {
        this.enabled = true;
        this.sounds = {};
        this.initializeSounds();
    }

    initializeSounds() {
        // Create audio contexts for different sounds
        // Note: In a real implementation, you would load actual audio files
        this.sounds = {
            correct: this.createTone(800, 0.2, 'sine'),
            incorrect: this.createTone(200, 0.3, 'sawtooth'),
            emergency: this.createTone(1000, 0.1, 'square'),
            aircraftSpawn: this.createTone(600, 0.1, 'sine'),
            click: this.createTone(1000, 0.05, 'sine')
        };
    }

    createTone(frequency, duration, type = 'sine') {
        // Simple tone generator using Web Audio API
        return () => {
            if (!this.enabled) return;
            
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = type;
            
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + duration);
        };
    }

    play(soundName) {
        if (this.sounds[soundName]) {
            this.sounds[soundName]();
        }
    }

    setEnabled(enabled) {
        this.enabled = enabled;
    }
}

// Tutorial System
class TutorialSystem {
    constructor(gameEngine) {
        this.gameEngine = gameEngine;
        this.currentStep = 0;
        this.steps = [
            {
                title: 'Welcome to ATC Math Game!',
                content: 'You are an Air Traffic Controller. Click on aircraft to select them and solve math problems.',
                target: '#radarCanvas',
                action: 'highlight'
            },
            {
                title: 'Select an Aircraft',
                content: 'Click on any aircraft (green dot) to select it and see its information.',
                target: '#radarCanvas',
                action: 'highlight'
            },
            {
                title: 'Solve Math Problems',
                content: 'When you select an aircraft, you\'ll get a math problem. Solve it to help the aircraft.',
                target: '#mathProblem',
                action: 'highlight'
            },
            {
                title: 'Handle Emergencies',
                content: 'Red aircraft indicate emergencies. Solve their problems quickly!',
                target: '#emergencyPanel',
                action: 'highlight'
            },
            {
                title: 'Manage Runways',
                content: 'Keep track of runway availability and aircraft schedules.',
                target: '#airportManagement',
                action: 'highlight'
            }
        ];
        this.active = false;
    }

    start() {
        this.active = true;
        this.currentStep = 0;
        this.showStep();
    }

    showStep() {
        if (this.currentStep >= this.steps.length) {
            this.end();
            return;
        }

        const step = this.steps[this.currentStep];
        
        // Create tutorial overlay
        const overlay = document.createElement('div');
        overlay.id = 'tutorialOverlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            z-index: 1000;
            display: flex;
            justify-content: center;
            align-items: center;
        `;

        const modal = document.createElement('div');
        modal.style.cssText = `
            background: #000;
            border: 2px solid #00ff00;
            border-radius: 10px;
            padding: 30px;
            max-width: 500px;
            text-align: center;
            color: #00ff00;
            font-family: 'Courier New', monospace;
        `;

        modal.innerHTML = `
            <h2>${step.title}</h2>
            <p style="margin: 20px 0; color: #fff;">${step.content}</p>
            <button id="tutorialNext" style="
                padding: 10px 20px;
                background: #00ff00;
                color: #000;
                border: none;
                border-radius: 5px;
                font-family: 'Courier New', monospace;
                font-weight: bold;
                cursor: pointer;
                margin-right: 10px;
            ">Next</button>
            <button id="tutorialSkip" style="
                padding: 10px 20px;
                background: #666;
                color: #fff;
                border: none;
                border-radius: 5px;
                font-family: 'Courier New', monospace;
                cursor: pointer;
            ">Skip Tutorial</button>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        // Add event listeners
        document.getElementById('tutorialNext').addEventListener('click', () => {
            this.nextStep();
        });

        document.getElementById('tutorialSkip').addEventListener('click', () => {
            this.end();
        });

        // Highlight target element
        if (step.target) {
            this.highlightElement(step.target);
        }
    }

    highlightElement(selector) {
        const element = document.querySelector(selector);
        if (element) {
            element.style.boxShadow = '0 0 20px #00ff00';
            element.style.border = '2px solid #00ff00';
        }
    }

    nextStep() {
        this.removeOverlay();
        this.currentStep++;
        this.showStep();
    }

    end() {
        this.removeOverlay();
        this.active = false;
        
        // Remove highlights
        document.querySelectorAll('*').forEach(el => {
            el.style.boxShadow = '';
            el.style.border = '';
        });
    }

    removeOverlay() {
        const overlay = document.getElementById('tutorialOverlay');
        if (overlay) {
            overlay.remove();
        }
    }
}

// Initialize the game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Initialize game components
    window.atcGame = new ATCGame();
    window.gameStats = new GameStatistics();
    window.soundManager = new SoundManager();
    
    // Start tutorial for new players
    if (!localStorage.getItem('atcGameTutorialCompleted')) {
        setTimeout(() => {
            window.tutorial = new TutorialSystem(window.atcGame.getGameEngine());
            window.tutorial.start();
            localStorage.setItem('atcGameTutorialCompleted', 'true');
        }, 1000);
    }
    
    console.log('ATC Math Game fully loaded and ready!');
});
