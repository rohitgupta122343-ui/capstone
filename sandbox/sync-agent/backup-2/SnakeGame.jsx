import React, { useState, useEffect, useRef, useCallback } from 'react';

// Constants
const GRID_SIZE = 20; // 20x20 grid
const INITIAL_SPEED = 120; // ms per tick

const GAME_MODES = {
  CLASSIC: { id: 'CLASSIC', name: 'Classic', desc: 'Walls kill. Eat apples, grow long.' },
  PACMAN: { id: 'PACMAN', name: 'Pass-Through', desc: 'Walls wrap around to the other side.' },
  OBSTACLES: { id: 'OBSTACLES', name: 'Maze Blocks', desc: 'Avoid random walls spawning inside.' },
  CHAOS: { id: 'CHAOS', name: 'Chaos Mode', desc: 'Power-ups, speed boosts & shrinking portals!' }
};

const THEMES = [
  { id: 'emerald', name: 'Emerald', head: '#22c55e', body: '#16a34a', bg: '#090d12', grid: '#161b22' },
  { id: 'neon', name: 'Cyberpunk', head: '#ec4899', body: '#8b5cf6', bg: '#090514', grid: '#1e1b2e' },
  { id: 'sunset', name: 'Sunset', head: '#f97316', body: '#eab308', bg: '#140d09', grid: '#2a1a12' },
  { id: 'matrix', name: 'Matrix', head: '#4ade80', body: '#15803d', bg: '#021005', grid: '#06260d' },
  { id: 'ocean', name: 'Abyss', head: '#38bdf8', body: '#0284c7', bg: '#040d1a', grid: '#0b1d33' }
];

const ACHIEVEMENTS_DATA = [
  { id: 'first_bite', title: 'First Bite', desc: 'Eat your first apple', icon: '🍎', unlocked: false },
  { id: 'score_10', title: 'Appetizer', desc: 'Reach a score of 10', icon: '🐛', unlocked: false },
  { id: 'score_25', title: 'Growing Fast', desc: 'Reach a score of 25', icon: '🐍', unlocked: false },
  { id: 'score_50', title: 'Anaconda', desc: 'Reach a score of 50', icon: '🐉', unlocked: false },
  { id: 'golden_eater', title: 'Midas Touch', desc: 'Eat a Golden Apple', icon: '🌟', unlocked: false },
  { id: 'speed_demon', title: 'Vroom Vroom', desc: 'Catch a Speed Boost', icon: '⚡', unlocked: false },
  { id: 'chaos_survivor', title: 'Chaos Master', desc: 'Play and score in Chaos Mode', icon: '🌀', unlocked: false }
];

const SHOP_ITEMS = [
  { id: 'skin_classic', name: 'Classic Green', type: 'theme', value: 'emerald', cost: 0, icon: '🟢' },
  { id: 'skin_neon', name: 'Cyber Neon', type: 'theme', value: 'neon', cost: 50, icon: '🟣' },
  { id: 'skin_sunset', name: 'Sunset Glow', type: 'theme', value: 'sunset', cost: 100, icon: '🟠' },
  { id: 'skin_matrix', name: 'Matrix Code', type: 'theme', value: 'matrix', cost: 150, icon: '🟩' },
  { id: 'skin_ocean', name: 'Deep Abyss', type: 'theme', value: 'ocean', cost: 200, icon: '🔵' }
];

export default function SnakeGame() {
  const [gameState, setGameState] = useState('IDLE');
  const [mode, setMode] = useState(GAME_MODES.CLASSIC);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => parseInt(localStorage.getItem('snake_highscore') || '0'));
  const [coins, setCoins] = useState(() => parseInt(localStorage.getItem('snake_coins') || '0'));
  
  const [selectedTheme, setSelectedTheme] = useState(THEMES[0]);
  const [speedSetting, setSpeedSetting] = useState('normal');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [activeTab, setActiveTab] = useState('achievements');
  const [achievements, setAchievements] = useState(() => {
    const saved = localStorage.getItem('snake_achievements');
    return saved ? JSON.parse(saved) : ACHIEVEMENTS_DATA;
  });
  const [unlockedSkins, setUnlockedSkins] = useState(() => {
    const saved = localStorage.getItem('snake_skins');
    return saved ? JSON.parse(saved) : ['skin_classic'];
  });
  const [latestAchievement, setLatestAchievement] = useState(null);
  const [showShopModal, setShowShopModal] = useState(false);

  const canvasRef = useRef(null);
  const snakeRef = useRef([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 }
  ]);
  const dirRef = useRef({ x: 0, y: -1 });
  const nextDirRef = useRef({ x: 0, y: -1 });
  const foodRef = useRef({ x: 5, y: 5, type: 'normal' });
  const obstaclesRef = useRef([]);
  const particlesRef = useRef([]);
  const speedBoostTimerRef = useRef(0);

  const playSound = useCallback((type) => {
    if (!soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (type === 'eat') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.1);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 'golden') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.2);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(100, now + 0.4);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'boost') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(500, now);
        osc.frequency.exponentialRampToValueAtTime(900, now + 0.15);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch (e) {
      console.error(e);
    }
  }, [soundEnabled]);

  const triggerAchievement = useCallback((id) => {
    setAchievements(prev => {
      const idx = prev.findIndex(a => a.id === id);
      if (idx !== -1 && !prev[idx].unlocked) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], unlocked: true };
        localStorage.setItem('snake_achievements', JSON.stringify(updated));
        setLatestAchievement(updated[idx]);
        setTimeout(() => setLatestAchievement(null), 3500);
        return updated;
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    localStorage.setItem('snake_highscore', highScore.toString());
  }, [highScore]);

  useEffect(() => {
    localStorage.setItem('snake_coins', coins.toString());
  }, [coins]);

  const spawnFood = useCallback((currentSnake, currentObstacles) => {
    let newX, newY, collision;
    const isChaos = mode.id === 'CHAOS';
    
    do {
      newX = Math.floor(Math.random() * GRID_SIZE);
      newY = Math.floor(Math.random() * GRID_SIZE);
      collision = currentSnake.some(seg => seg.x === newX && seg.y === newY) ||
                  currentObstacles.some(obs => obs.x === newX && obs.y === newY);
    } while (collision);

    let type = 'normal';
    const rand = Math.random();
    if (isChaos) {
      if (rand < 0.15) type = 'golden';
      else if (rand < 0.25) type = 'speed';
      else if (rand < 0.35) type = 'portal';
    } else {
      if (rand < 0.12) type = 'golden';
    }

    foodRef.current = { x: newX, y: newY, type };
  }, [mode]);

  const startGame = () => {
    snakeRef.current = [
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 }
    ];
    dirRef.current = { x: 0, y: -1 };
    nextDirRef.current = { x: 0, y: -1 };

    let obs = [];
    if (mode.id === 'OBSTACLES' || mode.id === 'CHAOS') {
      for (let i = 0; i < 12; i++) {
        let ox, oy, coll;
        do {
          ox = Math.floor(Math.random() * GRID_SIZE);
          oy = Math.floor(Math.random() * GRID_SIZE);
          coll = (Math.abs(ox - 10) < 3 && Math.abs(oy - 10) < 3) ||
                 obs.some(o => o.x === ox && o.y === oy);
        } while (coll);
        obs.push({ x: ox, y: oy });
      }
    }
    obstaclesRef.current = obs;

    spawnFood(snakeRef.current, obs);
    particlesRef.current = [];
    speedBoostTimerRef.current = 0;
    
    setScore(0);
    setGameState('PLAYING');
  };

  const addParticles = (x, y, color) => {
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 2 + 1;
      particlesRef.current.push({
        x: x + 0.5,
        y: y + 0.5,
        vx: Math.cos(angle) * speed * 0.1,
        vy: Math.sin(angle) * speed * 0.1,
        color,
        life: 1.0
      });
    }
  };

  const gameTick = useCallback(() => {
    if (gameState !== 'PLAYING') return;

    dirRef.current = nextDirRef.current;
    const head = { 
      x: snakeRef.current[0].x + dirRef.current.x, 
      y: snakeRef.current[0].y + dirRef.current.y 
    };

    if (mode.id === 'PACMAN') {
      if (head.x < 0) head.x = GRID_SIZE - 1;
      if (head.x >= GRID_SIZE) head.x = 0;
      if (head.y < 0) head.y = GRID_SIZE - 1;
      if (head.y >= GRID_SIZE) head.y = 0;
    } else {
      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        playSound('gameover');
        setGameState('GAMEOVER');
        return;
      }
    }

    if (snakeRef.current.some(seg => seg.x === head.x && seg.y === head.y)) {
      playSound('gameover');
      setGameState('GAMEOVER');
      return;
    }

    if (obstaclesRef.current.some(obs => obs.x === head.x && obs.y === head.y)) {
      playSound('gameover');
      setGameState('GAMEOVER');
      return;
    }

    const newSnake = [head, ...snakeRef.current];
    const food = foodRef.current;

    if (head.x === food.x && head.y === food.y) {
      let points = 1;
      let coinEarned = 1;

      if (food.type === 'golden') {
        points = 5;
        coinEarned = 5;
        playSound('golden');
        triggerAchievement('golden_eater');
        addParticles(food.x, food.y, '#eab308');
      } else if (food.type === 'speed') {
        points = 2;
        coinEarned = 2;
        speedBoostTimerRef.current = 25;
        playSound('boost');
        triggerAchievement('speed_demon');
        addParticles(food.x, food.y, '#38bdf8');
      } else if (food.type === 'portal') {
        points = 3;
        coinEarned = 3;
        if (newSnake.length > 4) {
          newSnake.pop();
          newSnake.pop();
        }
        playSound('golden');
        addParticles(food.x, food.y, '#a855f7');
      } else {
        playSound('eat');
        addParticles(food.x, food.y, '#22c55e');
      }

      setScore(prev => {
        const nextScore = prev + points;
        if (nextScore > highScore) setHighScore(nextScore);
        
        if (nextScore >= 1) triggerAchievement('first_bite');
        if (nextScore >= 10) triggerAchievement('score_10');
        if (nextScore >= 25) triggerAchievement('score_25');
        if (nextScore >= 50) triggerAchievement('score_50');
        if (mode.id === 'CHAOS') triggerAchievement('chaos_survivor');

        return nextScore;
      });

      setCoins(prev => prev + coinEarned);
      spawnFood(newSnake, obstaclesRef.current);
    } else {
      newSnake.pop();
    }

    snakeRef.current = newSnake;

    if (speedBoostTimerRef.current > 0) {
      speedBoostTimerRef.current -= 1;
    }
  }, [gameState, mode, highScore, spawnFood, triggerAchievement, playSound]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let baseInterval = INITIAL_SPEED;
    if (speedSetting === 'slow') baseInterval = 160;
    if (speedSetting === 'fast') baseInterval = 90;
    if (speedSetting === 'hyper') baseInterval = 65;

    const currentInterval = speedBoostTimerRef.current > 0 ? Math.max(45, baseInterval * 0.65) : baseInterval;

    const interval = setInterval(gameTick, currentInterval);
    return () => clearInterval(interval);
  }, [gameState, speedSetting, gameTick]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(key)) {
        e.preventDefault();
      }

      if (key === ' ' || key === 'p' || key === 'P') {
        if (gameState === 'PLAYING') setGameState('PAUSED');
        else if (gameState === 'PAUSED') setGameState('PLAYING');
        return;
      }

      if (gameState !== 'PLAYING') return;

      const currentDir = dirRef.current;

      if ((key === 'ArrowUp' || key === 'w' || key === 'W') && currentDir.y === 0) {
        nextDirRef.current = { x: 0, y: -1 };
      } else if ((key === 'ArrowDown' || key === 's' || key === 'S') && currentDir.y === 0) {
        nextDirRef.current = { x: 0, y: 1 };
      } else if ((key === 'ArrowLeft' || key === 'a' || key === 'A') && currentDir.x === 0) {
        nextDirRef.current = { x: -1, y: 0 };
      } else if ((key === 'ArrowRight' || key === 'd' || key === 'D') && currentDir.x === 0) {
        nextDirRef.current = { x: 1, y: 0 };
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const cellSize = width / GRID_SIZE;

      ctx.fillStyle = selectedTheme.bg;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = selectedTheme.grid;
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(width, i * cellSize);
        ctx.stroke();
      }

      obstaclesRef.current.forEach(obs => {
        ctx.fillStyle = '#334155';
        ctx.shadowColor = '#1e293b';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.roundRect(obs.x * cellSize + 2, obs.y * cellSize + 2, cellSize - 4, cellSize - 4, 4);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      const food = foodRef.current;
      if (food) {
        ctx.save();
        ctx.translate((food.x + 0.5) * cellSize, (food.y + 0.5) * cellSize);
        
        let icon = '🍎';
        if (food.type === 'golden') icon = '🌟';
        else if (food.type === 'speed') icon = '⚡';
        else if (food.type === 'portal') icon = '🌀';

        ctx.shadowColor = food.type === 'golden' ? '#eab308' : food.type === 'speed' ? '#38bdf8' : food.type === 'portal' ? '#a855f7' : '#ef4444';
        ctx.shadowBlur = 12;
        ctx.font = `${cellSize * 0.75}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, 0, 0);
        ctx.restore();
      }

      const snake = snakeRef.current;
      snake.forEach((seg, index) => {
        const isHead = index === 0;
        ctx.fillStyle = isHead ? selectedTheme.head : selectedTheme.body;
        ctx.shadowColor = isHead ? selectedTheme.head : 'transparent';
        ctx.shadowBlur = isHead ? 10 : 0;

        ctx.beginPath();
        const padding = isHead ? 1 : 2;
        ctx.roundRect(
          seg.x * cellSize + padding, 
          seg.y * cellSize + padding, 
          cellSize - (padding * 2), 
          cellSize - (padding * 2), 
          isHead ? 6 : 4
        );
        ctx.fill();
        ctx.shadowBlur = 0;

        if (isHead) {
          ctx.fillStyle = '#ffffff';
          const dx = dirRef.current.x;
          const dy = dirRef.current.y;
          
          let eye1x = seg.x * cellSize + cellSize * 0.3;
          let eye1y = seg.y * cellSize + cellSize * 0.3;
          let eye2x = seg.x * cellSize + cellSize * 0.7;
          let eye2y = seg.y * cellSize + cellSize * 0.7;

          if (dx === 1) { eye1x = eye2x = seg.x * cellSize + cellSize * 0.75; eye1y = seg.y * cellSize + cellSize * 0.25; eye2y = seg.y * cellSize + cellSize * 0.75; }
          else if (dx === -1) { eye1x = eye2x = seg.x * cellSize + cellSize * 0.25; eye1y = seg.y * cellSize + cellSize * 0.25; eye2y = seg.y * cellSize + cellSize * 0.75; }
          else if (dy === 1) { eye1y = eye2y = seg.y * cellSize + cellSize * 0.75; eye1x = seg.x * cellSize + cellSize * 0.25; eye2x = seg.x * cellSize + cellSize * 0.75; }
          else if (dy === -1) { eye1y = eye2y = seg.y * cellSize + cellSize * 0.25; eye1x = seg.x * cellSize + cellSize * 0.25; eye2x = seg.x * cellSize + cellSize * 0.75; }

          ctx.beginPath();
          ctx.arc(eye1x, eye1y, cellSize * 0.12, 0, Math.PI * 2);
          ctx.arc(eye2x, eye2y, cellSize * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      particlesRef.current.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.04;
        if (p.life <= 0) {
          particlesRef.current.splice(idx, 1);
          return;
        }
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x * cellSize, p.y * cellSize, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [selectedTheme]);

  const handleShopItemClick = (item) => {
    if (unlockedSkins.includes(item.id)) {
      const theme = THEMES.find(t => t.id === item.value);
      if (theme) setSelectedTheme(theme);
    } else if (coins >= item.cost) {
      setCoins(prev => prev - item.cost);
      const newUnlocked = [...unlockedSkins, item.id];
      setUnlockedSkins(newUnlocked);
      localStorage.setItem('snake_skins', JSON.stringify(newUnlocked));
      const theme = THEMES.find(t => t.id === item.value);
      if (theme) setSelectedTheme(theme);
    }
  };

  return (
    <div className="arcade-container">
      <header className="arcade-header">
        <div className="logo-area">
          <span className="logo-icon">🐍</span>
          <div>
            <h1 className="arcade-title">NEON SNAKE ARCADE</h1>
            <div className="subtitle">Mode: {mode.name}</div>
          </div>
        </div>

        <div className="stats-bar">
          <div className="stat-box">
            <div className="stat-label">Score</div>
            <div className="stat-value">{score}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">High Score</div>
            <div className="stat-value highlight">{highScore}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Coins</div>
            <div className="stat-value">🪙 {coins}</div>
          </div>
        </div>

        <div className="controls-header">
          <button 
            className={`icon-btn ${soundEnabled ? 'active' : ''}`}
            onClick={() => setSoundEnabled(!soundEnabled)}
            title="Toggle Sound"
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>
          <button 
            className="icon-btn"
            onClick={() => setShowShopModal(true)}
            title="Shop & Themes"
          >
            🛍️
          </button>
        </div>
      </header>

      <div className="game-main-layout">
        <aside className="sidebar-left">
          <div className="panel">
            <div className="panel-title">🎮 Game Modes</div>
            <div className="mode-grid">
              {Object.values(GAME_MODES).map((m) => (
                <div 
                  key={m.id}
                  className={`mode-card ${mode.id === m.id ? 'selected' : ''}`}
                  onClick={() => { if (gameState !== 'PLAYING') setMode(m); }}
                >
                  <div className="mode-name">{m.name}</div>
                  <div className="mode-desc">{m.desc}</div>
                </div>
              ))}
            </div>

            <div className="customizer-group">
              <span className="customizer-label">Speed Settings</span>
              <div className="speed-options">
                {['slow', 'normal', 'fast', 'hyper'].map(spd => (
                  <button
                    key={spd}
                    className={`speed-btn ${speedSetting === spd ? 'selected' : ''}`}
                    onClick={() => setSpeedSetting(spd)}
                  >
                    {spd.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <div className="canvas-container">
          <canvas 
            ref={canvasRef} 
            width={480} 
            height={480}
          />

          {gameState === 'IDLE' && (
            <div className="game-overlay">
              <div className="overlay-title">READY TO SLITHER?</div>
              <div className="overlay-subtitle">Use Arrow Keys or WASD to navigate. Eat apples, avoid walls, collect coins & power-ups!</div>
              <button className="primary-btn" onClick={startGame}>
                ▶ START GAME
              </button>
            </div>
          )}

          {gameState === 'PAUSED' && (
            <div className="game-overlay">
              <div className="overlay-title">GAME PAUSED</div>
              <div className="overlay-subtitle">Take a breather. Press Resume to continue your run.</div>
              <button className="primary-btn" onClick={() => setGameState('PLAYING')}>
                ▶ RESUME GAME
              </button>
            </div>
          )}

          {gameState === 'GAMEOVER' && (
            <div className="game-overlay">
              <div className="overlay-title" style={{ color: '#ef4444' }}>GAME OVER</div>
              <div className="overlay-subtitle">
                Final Score: <strong>{score}</strong><br/>
                Coins Earned: <strong>🪙 +{score}</strong>
              </div>
              <button className="primary-btn" onClick={startGame}>
                🔄 PLAY AGAIN
              </button>
            </div>
          )}
        </div>

        <aside className="sidebar-right">
          <div className="panel" style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}>
              <button 
                className={`speed-btn ${activeTab === 'achievements' ? 'selected' : ''}`}
                onClick={() => setActiveTab('achievements')}
              >
                🏆 Badges
              </button>
              <button 
                className={`speed-btn ${activeTab === 'legend' ? 'selected' : ''}`}
                onClick={() => setActiveTab('legend')}
              >
                📖 Legend
              </button>
            </div>

            {activeTab === 'achievements' && (
              <div className="achievement-list">
                {achievements.map(ach => (
                  <div key={ach.id} className={`achievement-item ${ach.unlocked ? 'unlocked' : ''}`}>
                    <span className="ach-icon">{ach.icon}</span>
                    <div className="ach-info">
                      <div className="ach-title">{ach.title}</div>
                      <div className="ach-desc">{ach.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'legend' && (
              <div className="legend-list">
                <div className="legend-item">
                  <div className="legend-icon apple">🍎</div>
                  <div className="legend-text">
                    <strong>Normal Apple</strong>
                    <span>+1 Score, +1 Coin</span>
                  </div>
                </div>
                <div className="legend-item">
                  <div className="legend-icon golden">🌟</div>
                  <div className="legend-text">
                    <strong>Golden Apple</strong>
                    <span>+5 Score, +5 Coins</span>
                  </div>
                </div>
                <div className="legend-item">
                  <div className="legend-icon speed">⚡</div>
                  <div className="legend-text">
                    <strong>Speed Boost</strong>
                    <span>Temporary hyper speed</span>
                  </div>
                </div>
                <div className="legend-item">
                  <div className="legend-icon portal">🌀</div>
                  <div className="legend-text">
                    <strong>Portal Food</strong>
                    <span>+3 Score & shrinks snake</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      <div className="mobile-controls">
        <div className="dpad-row">
          <button className="dpad-btn" onClick={() => { if(dirRef.current.y === 0) nextDirRef.current = { x: 0, y: -1 }; }}>⬆️</button>
        </div>
        <div className="dpad-row">
          <button className="dpad-btn" onClick={() => { if(dirRef.current.x === 0) nextDirRef.current = { x: -1, y: 0 }; }}>⬅️</button>
          <button className="dpad-btn" onClick={() => { if(dirRef.current.x === 0) nextDirRef.current = { x: 1, y: 0 }; }}>➡️</button>
        </div>
        <div className="dpad-row">
          <button className="dpad-btn" onClick={() => { if(dirRef.current.y === 0) nextDirRef.current = { x: 0, y: 1 }; }}>⬇️</button>
        </div>
      </div>

      {latestAchievement && (
        <div className="achievement-toast">
          <span className="toast-icon">{latestAchievement.icon}</span>
          <div className="toast-text">
            <div className="toast-heading">Achievement Unlocked!</div>
            <div className="toast-title">{latestAchievement.title}</div>
            <div className="toast-desc">{latestAchievement.desc}</div>
          </div>
        </div>
      )}

      {showShopModal && (
        <div className="modal-backdrop" onClick={() => setShowShopModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowShopModal(false)}>✕</button>
            <div className="panel-title" style={{ fontSize: '18px' }}>🛍️ Arcade Skin Shop</div>
            <div className="subtitle" style={{ marginBottom: '16px' }}>Spend coins earned from eating apples to unlock custom neon color themes!</div>
            
            <div style={{ fontSize: '14px', marginBottom: '12px', fontWeight: '600', color: 'var(--golden)' }}>
              Available Coins: 🪙 {coins}
            </div>

            <div className="shop-grid">
              {SHOP_ITEMS.map(item => {
                const isOwned = unlockedSkins.includes(item.id);
                const isEquipped = selectedTheme.id === item.value;
                return (
                  <div key={item.id} className={`shop-item ${isOwned ? 'owned' : ''}`}>
                    <div className="shop-preview">{item.icon}</div>
                    <div className="shop-item-name">{item.name}</div>
                    {isEquipped ? (
                      <button className="shop-btn equipped" disabled>Equipped</button>
                    ) : isOwned ? (
                      <button className="shop-btn equip" onClick={() => handleShopItemClick(item)}>Equip</button>
                    ) : (
                      <button 
                        className="shop-btn buy" 
                        onClick={() => handleShopItemClick(item)}
                        style={{ opacity: coins >= item.cost ? 1 : 0.5 }}
                      >
                        🪙 {item.cost}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
