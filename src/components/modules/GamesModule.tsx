import React, { useState, useEffect, useRef } from 'react';
import {
  RotateCw,
  Shuffle,
  Play,
  RotateCcw,
} from 'lucide-react';
import { storage } from '../../services/storage';
import { Student } from '../../types';
import { audioFX } from '../../services/audio';

const MEMORY_CARDS_DATA = [
  { id: '1', pairId: 'a', label: 'Newton’s 2nd Law', match: 'F = m · a' },
  { id: '2', pairId: 'a', label: 'F = m · a', match: 'Newton’s 2nd Law' },
  { id: '3', pairId: 'b', label: 'Kinetic Energy', match: 'E_k = ½ m v²' },
  { id: '4', pairId: 'b', label: 'E_k = ½ m v²', match: 'Kinetic Energy' },
  { id: '5', pairId: 'c', label: 'Ohm’s Law', match: 'V = I · R' },
  { id: '6', pairId: 'c', label: 'V = I · R', match: 'Ohm’s Law' },
  { id: '7', pairId: 'd', label: 'Trig Identity', match: 'sin²θ + cos²θ = 1' },
  { id: '8', pairId: 'd', label: 'sin²θ + cos²θ = 1', match: 'Trig Identity' },
  { id: '9', pairId: 'e', label: 'Speed of Light', match: 'c ≈ 3 × 10⁸ m/s' },
  { id: '10', pairId: 'e', label: 'c ≈ 3 × 10⁸ m/s', match: 'Speed of Light' },
  { id: '11', pairId: 'f', label: 'Universal Gravity', match: 'G ≈ 6.67 × 10⁻¹¹' },
  { id: '12', pairId: 'f', label: 'G ≈ 6.67 × 10⁻¹¹', match: 'Universal Gravity' },
];

const DEBATE_TOPICS = [
  'Artificial Intelligence: Will AI enhance or disrupt traditional classroom education?',
  'Space Exploration vs Ocean Exploration: Where should scientific funding go?',
  'Renewable Energy in India: Solar vs Nuclear Power for net-zero goals.',
  'Quantum Computing: Implications for cryptography and financial privacy.',
  'Free Market Economy vs Social Welfare: The ideal model for developing nations.',
  'Genetic Engineering in Agriculture: Ethical perspectives and food security.',
  'Mental Health in High School: Prioritizing academic rigor vs student wellbeing.',
];

export const GamesModule: React.FC = () => {
  const [activeGame, setActiveGame] = useState<
    'picker' | 'wheel' | 'quickfire' | 'memory' | 'topic' | 'snake' | 'space' | 'brick'
  >('picker');
  const [students] = useState<Student[]>(() => storage.getStudents());

  // 1. RANDOM PICKER STATE
  const [pickedStudent, setPickedStudent] = useState<Student | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [teamCount, setTeamCount] = useState<number>(2);
  const [generatedTeams, setGeneratedTeams] = useState<Student[][]>([]);

  // 2. SPINNING WHEEL STATE
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [wheelOptions, setWheelOptions] = useState<string[]>([
    'Period 1: Physics',
    'Period 2: English',
    'Period 3: Math/Bio',
    'Period 4: Physics',
    'Period 5: AI & PE',
    'Period 6: Chemistry',
    'Bonus Class Trivia',
    'Fruit Break',
  ]);
  const [wheelWinner, setWheelWinner] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const wheelAngleRef = useRef<number>(0);

  // 3. QUICK-FIRE FLASHCARD STATE
  const [quickFireQuestions] = useState([
    { q: 'What is the acceleration due to gravity on Earth?', a: '9.8 m/s²' },
    { q: 'Formula for quadratic roots ax² + bx + c = 0?', a: 'x = (-b ± √(b² - 4ac)) / (2a)' },
    { q: 'Which quantum number specifies orbital shape?', a: 'Azimuthal (l)' },
    { q: 'Who is the author of "The Portrait of a Lady"?', a: 'Khushwant Singh' },
    { q: 'What is Opportunity Cost?', a: 'The value of next best alternative forgone' },
  ]);
  const [quickFireIndex, setQuickFireIndex] = useState(0);
  const [quickFireShowAnswer, setQuickFireShowAnswer] = useState(false);

  // 4. MEMORY MATCH GAME STATE
  const [memoryCards, setMemoryCards] = useState(() =>
    [...MEMORY_CARDS_DATA].sort(() => Math.random() - 0.5)
  );
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  // 5. TOPIC PICKER STATE
  const [currentTopic, setCurrentTopic] = useState<string>(DEBATE_TOPICS[0]);

  // --- SNAKE GAME STATE ---
  const [snake, setSnake] = useState<{ x: number; y: number }[]>([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 },
  ]);
  const [snakeFood, setSnakeFood] = useState<{ x: number; y: number }>({ x: 5, y: 5 });
  const [snakeDir, setSnakeDir] = useState<{ x: number; y: number }>({ x: 0, y: -1 });
  const [snakeScore, setSnakeScore] = useState<number>(0);
  const [snakeGameOver, setSnakeGameOver] = useState<boolean>(false);
  const [snakePlaying, setSnakePlaying] = useState<boolean>(false);

  useEffect(() => {
    if (activeGame !== 'snake' || !snakePlaying || snakeGameOver) return;
    const interval = setInterval(() => {
      setSnake((prev) => {
        const head = { x: prev[0].x + snakeDir.x, y: prev[0].y + snakeDir.y };
        if (head.x < 0 || head.x >= 20 || head.y < 0 || head.y >= 20) {
          setSnakeGameOver(true);
          setSnakePlaying(false);
          audioFX.playError();
          return prev;
        }
        if (prev.some((seg) => seg.x === head.x && seg.y === head.y)) {
          setSnakeGameOver(true);
          setSnakePlaying(false);
          audioFX.playError();
          return prev;
        }
        const newSnake = [head, ...prev];
        if (head.x === snakeFood.x && head.y === snakeFood.y) {
          audioFX.playSuccess();
          setSnakeScore((s) => s + 10);
          setSnakeFood({
            x: Math.floor(Math.random() * 20),
            y: Math.floor(Math.random() * 20),
          });
        } else {
          newSnake.pop();
        }
        return newSnake;
      });
    }, 130);
    return () => clearInterval(interval);
  }, [activeGame, snakePlaying, snakeGameOver, snakeDir, snakeFood]);

  const handleStartSnake = () => {
    audioFX.playClick();
    setSnake([
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 },
    ]);
    setSnakeDir({ x: 0, y: -1 });
    setSnakeFood({ x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 20) });
    setSnakeScore(0);
    setSnakeGameOver(false);
    setSnakePlaying(true);
  };

  // --- SPACE DODGER STATE ---
  const spaceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spacePlaying, setSpacePlaying] = useState<boolean>(false);
  const [spaceScore, setSpaceScore] = useState<number>(0);
  const [spaceGameOver, setSpaceGameOver] = useState<boolean>(false);

  useEffect(() => {
    if (activeGame !== 'space' || !spacePlaying || spaceGameOver) return;
    const canvas = spaceCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let shipX = canvas.width / 2 - 15;
    const shipY = canvas.height - 40;
    const obstacles: { x: number; y: number; speed: number; w: number; h: number }[] = [];
    let frameId = 0;
    let scoreCounter = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') shipX = Math.max(0, shipX - 25);
      if (e.key === 'ArrowRight' || e.key === 'd') shipX = Math.min(canvas.width - 30, shipX + 25);
    };
    window.addEventListener('keydown', handleKeyDown);

    const loop = () => {
      if (!spacePlaying) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#f3efe6';
      ctx.fillRect(shipX, shipY, 30, 20);

      if (Math.random() < 0.04) {
        obstacles.push({
          x: Math.random() * (canvas.width - 25),
          y: -20,
          speed: 3 + Math.random() * 3,
          w: 25,
          h: 25,
        });
      }

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        obs.y += obs.speed;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

        if (
          shipX < obs.x + obs.w &&
          shipX + 30 > obs.x &&
          shipY < obs.y + obs.h &&
          shipY + 20 > obs.y
        ) {
          setSpaceGameOver(true);
          setSpacePlaying(false);
          audioFX.playError();
          window.removeEventListener('keydown', handleKeyDown);
          return;
        }

        if (obs.y > canvas.height) {
          obstacles.splice(i, 1);
          scoreCounter += 10;
          setSpaceScore(scoreCounter);
        }
      }

      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeGame, spacePlaying, spaceGameOver]);

  // --- BRICK BREAKER STATE ---
  const brickCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [brickPlaying, setBrickPlaying] = useState<boolean>(false);
  const [brickGameOver, setBrickGameOver] = useState<boolean>(false);
  const [brickWon, setBrickWon] = useState<boolean>(false);

  useEffect(() => {
    if (activeGame !== 'brick' || !brickPlaying) return;
    const canvas = brickCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let paddleX = canvas.width / 2 - 45;
    let ballX = canvas.width / 2;
    let ballY = canvas.height - 60;
    let dx = 3;
    let dy = -3;
    let lives = 3;

    const bricks: { x: number; y: number; status: number; w: number; h: number }[] = [];
    for (let c = 0; c < 5; c++) {
      for (let r = 0; r < 3; r++) {
        bricks.push({ x: c * 72 + 15, y: r * 25 + 30, status: 1, w: 60, h: 18 });
      }
    }

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const rootX = e.clientX - rect.left;
      paddleX = Math.max(0, Math.min(canvas.width - 90, rootX - 45));
    };
    canvas.addEventListener('mousemove', handleMouseMove);

    let frameId = 0;
    const loop = () => {
      if (!brickPlaying) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let activeBricks = 0;
      for (const b of bricks) {
        if (b.status === 1) {
          activeBricks++;
          ctx.fillStyle = '#c9a24d';
          ctx.fillRect(b.x, b.y, b.w, b.h);

          if (
            ballX > b.x &&
            ballX < b.x + b.w &&
            ballY > b.y &&
            ballY < b.y + b.h
          ) {
            dy = -dy;
            b.status = 0;
            audioFX.playTick();
          }
        }
      }

      if (activeBricks === 0) {
        setBrickWon(true);
        setBrickPlaying(false);
        audioFX.playSuccess();
        return;
      }

      ctx.fillStyle = '#789c80';
      ctx.fillRect(paddleX, canvas.height - 25, 90, 12);

      ctx.beginPath();
      ctx.arc(ballX, ballY, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#f3efe6';
      ctx.fill();
      ctx.closePath();

      ballX += dx;
      ballY += dy;

      if (ballX + dx > canvas.width - 8 || ballX + dx < 8) dx = -dx;
      if (ballY + dx < 8) dy = -dy;
      else if (ballY > canvas.height - 30) {
        if (ballX > paddleX && ballX < paddleX + 90) {
          dy = -dy;
        } else {
          lives--;
          if (lives <= 0) {
            setBrickGameOver(true);
            setBrickPlaying(false);
            audioFX.playError();
            canvas.removeEventListener('mousemove', handleMouseMove);
            return;
          } else {
            ballX = canvas.width / 2;
            ballY = canvas.height - 60;
            dy = -3;
          }
        }
      }

      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frameId);
      canvas.removeEventListener('mousemove', handleMouseMove);
    };
  }, [activeGame, brickPlaying]);

  useEffect(() => {
    if (activeGame !== 'wheel') return;
    drawWheel();
  }, [activeGame, wheelOptions]);

  const drawWheel = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const radius = width / 2 - 12;
    const cx = width / 2;
    const cy = height / 2;

    ctx.clearRect(0, 0, width, height);

    const numSlices = wheelOptions.length;
    const sliceAngle = (2 * Math.PI) / numSlices;
    const slices = [
      { fill: '#1f4f39', text: '#f3efe6' },
      { fill: '#c9a24d', text: '#050507' },
      { fill: '#2c3339', text: '#f3efe6' },
      { fill: '#789c80', text: '#050507' },
      { fill: '#153929', text: '#e0be6f' },
      { fill: '#a68236', text: '#050507' },
      { fill: '#2d6a4f', text: '#f3efe6' },
      { fill: '#d6cfc2', text: '#050507' },
    ];

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(wheelAngleRef.current);

    for (let i = 0; i < numSlices; i++) {
      const start = i * sliceAngle;
      const end = start + sliceAngle;
      const style = slices[i % slices.length];

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, start, end);
      ctx.fillStyle = style.fill;
      ctx.fill();
      ctx.strokeStyle = '#050507';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.rotate(start + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = style.text;
      ctx.font = 'bold 12px Chakra Petch, sans-serif';
      ctx.fillText(wheelOptions[i], radius - 20, 4);
      ctx.restore();
    }

    // Center Core
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#050507';
    ctx.fill();
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.restore();

    // Top Pointer Arrow
    ctx.fillStyle = '#f3efe6';
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 12, 10);
    ctx.lineTo(cx + 12, 10);
    ctx.lineTo(cx, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  const handleSpinWheel = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setWheelWinner(null);
    audioFX.playClick();

    const spinDuration = 3500;
    const startAngle = wheelAngleRef.current;
    const targetAddition = (5 + Math.random() * 5) * 2 * Math.PI + Math.random() * 2 * Math.PI;
    const startTime = performance.now();

    const animateSpin = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / spinDuration);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      wheelAngleRef.current = startAngle + targetAddition * easeOut;

      drawWheel();

      if (Math.floor(elapsed / 150) % 2 === 0) {
        audioFX.playTick();
      }

      if (progress < 1) {
        requestAnimationFrame(animateSpin);
      } else {
        setIsSpinning(false);
        const totalAngle = wheelAngleRef.current % (2 * Math.PI);
        const normalized = (2 * Math.PI - (totalAngle % (2 * Math.PI))) % (2 * Math.PI);
        const pointerAngle = (normalized + (3 * Math.PI) / 2) % (2 * Math.PI);
        const sliceAngle = (2 * Math.PI) / wheelOptions.length;
        const winnerIndex = Math.floor(pointerAngle / sliceAngle) % wheelOptions.length;

        const winner = wheelOptions[winnerIndex];
        setWheelWinner(winner);
        audioFX.playSuccess();
      }
    };

    requestAnimationFrame(animateSpin);
  };

  const handlePickRandomStudent = () => {
    if (isPicking || students.length === 0) return;
    setIsPicking(true);
    audioFX.playClick();

    let counter = 0;
    const interval = setInterval(() => {
      const rand = students[Math.floor(Math.random() * students.length)];
      setPickedStudent(rand);
      audioFX.playTick();
      counter++;

      if (counter > 15) {
        clearInterval(interval);
        setIsPicking(false);
        audioFX.playSuccess();
      }
    }, 80);
  };

  const handleGenerateTeams = () => {
    audioFX.playClick();
    const shuffled = [...students].sort(() => Math.random() - 0.5);
    const teams: Student[][] = Array.from({ length: teamCount }, () => []);

    shuffled.forEach((std, idx) => {
      teams[idx % teamCount].push(std);
    });

    setGeneratedTeams(teams);
    audioFX.playSuccess();
  };

  const handleCardClick = (idx: number) => {
    if (flippedIndices.length === 2 || flippedIndices.includes(idx)) return;
    const card = memoryCards[idx];
    if (matchedPairIds.includes(card.pairId)) return;

    audioFX.playClick();
    const newFlipped = [...flippedIndices, idx];
    setFlippedIndices(newFlipped);

    if (newFlipped.length === 2) {
      setMoves((m) => m + 1);
      const first = memoryCards[newFlipped[0]];
      const second = memoryCards[newFlipped[1]];

      if (first.pairId === second.pairId) {
        audioFX.playSuccess();
        setMatchedPairIds((prev) => [...prev, first.pairId]);
        setFlippedIndices([]);
      } else {
        setTimeout(() => {
          setFlippedIndices([]);
        }, 900);
      }
    }
  };

  const handleResetMemory = () => {
    audioFX.playClick();
    setMemoryCards([...MEMORY_CARDS_DATA].sort(() => Math.random() - 0.5));
    setFlippedIndices([]);
    setMatchedPairIds([]);
    setMoves(0);
  };

  return (
    <div className="space-y-6">
      {/* Module Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-6 rounded-2xl jarvis-panel border border-[#789c80]/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded bg-[#153929]/90 border border-[#789c80]/40 text-[#e0be6f] font-mono-code text-xs font-bold uppercase">
              MODULE 07
            </span>
            <span className="text-xs font-mono-code text-[#9c968a]">CLASSROOM ACTIVITIES</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold font-hud text-[#f3efe6] mt-1">
            GAMES &amp; INTERACTIVE WARMUPS
          </h2>
          <p className="text-xs sm:text-sm text-[#c9c2b6] font-sans mt-0.5">
            Spinning wheel • Real student picker • Memory match • Debate topics
          </p>
        </div>

        {/* Activity Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
          {[
            { id: 'picker', label: 'Student Picker' },
            { id: 'wheel', label: 'Spinning Wheel' },
            { id: 'quickfire', label: 'Quick-Fire Quiz' },
            { id: 'memory', label: 'Memory Match' },
            { id: 'topic', label: 'Topic Picker' },
            { id: 'snake', label: '🐍 Snake Game' },
            { id: 'space', label: '🚀 Space Dodger' },
            { id: 'brick', label: '🧱 Brick Breaker' },
          ].map((act) => (
            <button
              key={act.id}
              onClick={() => {
                audioFX.playClick();
                setActiveGame(act.id as any);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-hud font-bold whitespace-nowrap transition cursor-pointer ${
                activeGame === act.id
                  ? 'bg-[#c9a24d] text-[#050507]'
                  : 'bg-[#171a1c] text-[#9c968a] hover:text-[#f3efe6] border border-[#789c80]/25'
              }`}
            >
              {act.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. STUDENT PICKER & TEAMS */}
      {activeGame === 'picker' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl jarvis-panel border border-[#789c80]/30 text-center flex flex-col items-center justify-center">
            <h3 className="font-hud font-bold text-base text-[#c9a24d] uppercase mb-2">
              Random Student Call-Out
            </h3>
            <p className="text-xs text-[#9c968a] font-sans mb-6">
              Picks fairly from the 21 Class 11 students with zero bias during active rounds.
            </p>

            <div className="w-full max-w-xs p-6 rounded-2xl bg-[#153929]/45 border border-[#c9a24d]/40 mb-6 min-h-[130px] flex flex-col items-center justify-center">
              {pickedStudent ? (
                <>
                  <div className="text-2xl sm:text-3xl font-hud font-extrabold text-[#f3efe6]">
                    {pickedStudent.name}
                  </div>
                  <div className="text-xs font-mono-code text-[#e0be6f] mt-1 uppercase font-bold">
                    Stream: {pickedStudent.stream}
                  </div>
                </>
              ) : (
                <div className="text-sm font-mono-code text-[#9c968a]">
                  Ready to pick student...
                </div>
              )}
            </div>

            <button
              onClick={handlePickRandomStudent}
              disabled={isPicking}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#c9a24d] hover:bg-[#e0be6f] text-[#050507] font-hud text-sm font-bold transition cursor-pointer"
            >
              <Shuffle className={`w-4 h-4 ${isPicking ? 'animate-spin' : ''}`} />
              <span>{isPicking ? 'SELECTING...' : 'PICK RANDOM STUDENT'}</span>
            </button>
          </div>

          <div className="p-4 sm:p-6 rounded-2xl jarvis-panel border border-[#789c80]/30 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-hud font-bold text-base text-[#c9a24d] uppercase">
                  Class 11 Team Divider
                </h3>
                <p className="text-xs text-[#9c968a] font-sans">
                  Evenly distributes 21 students across teams.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-mono-code text-[#c9c2b6]">Teams:</span>
                {[2, 3, 4].map((cnt) => (
                  <button
                    key={cnt}
                    onClick={() => setTeamCount(cnt)}
                    className={`w-7 h-7 rounded-lg text-xs font-hud font-bold cursor-pointer ${
                      teamCount === cnt
                        ? 'bg-[#c9a24d] text-[#050507] font-extrabold'
                        : 'bg-[#171a1c] text-[#9c968a] border border-[#2c3339]'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerateTeams}
              className="w-full py-2.5 rounded-xl bg-[#153929]/80 hover:bg-[#1f4f39] border border-[#789c80]/40 text-[#f3efe6] font-hud text-xs font-bold transition mb-4 cursor-pointer"
            >
              SHUFFLE &amp; CREATE {teamCount} TEAMS
            </button>

            {generatedTeams.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto">
                {generatedTeams.map((team, tIdx) => (
                  <div
                    key={tIdx}
                    className="p-3.5 rounded-xl bg-[#0b0d0e]/85 border border-[#789c80]/25 text-xs font-mono-code"
                  >
                    <div className="font-hud font-bold text-[#c9a24d] mb-2">
                      TEAM {String.fromCharCode(65 + tIdx)} ({team.length} Members)
                    </div>
                    <ul className="space-y-1">
                      {team.map((s) => (
                        <li key={s.id} className="text-[#f3efe6]">
                          • {s.name} <span className="text-[#9c968a]">({s.stream})</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. SPINNING WHEEL */}
      {activeGame === 'wheel' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-6 rounded-2xl jarvis-panel border border-[#789c80]/30 flex flex-col items-center justify-center">
            <h3 className="font-hud font-bold text-base text-[#c9a24d] uppercase mb-4">
              Classroom Activity Wheel
            </h3>

            <div className="relative w-full max-w-[280px] sm:max-w-[380px] aspect-square flex items-center justify-center">
              <canvas
                ref={canvasRef}
                width={380}
                height={380}
                className="w-full h-full drop-shadow-[0_12px_30px_rgba(0,0,0,0.65)]"
              />
            </div>

            {wheelWinner && (
              <div className="mt-4 p-3.5 rounded-xl bg-[#c9a24d]/20 border border-[#c9a24d] text-[#e0be6f] font-hud font-bold text-base animate-in zoom-in-95">
                🎉 SELECTED: {wheelWinner}
              </div>
            )}

            <button
              onClick={handleSpinWheel}
              disabled={isSpinning}
              className="mt-6 flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#c9a24d] hover:bg-[#e0be6f] text-[#050507] font-hud text-sm font-bold transition cursor-pointer"
            >
              <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
              <span>{isSpinning ? 'SPINNING...' : 'SPIN WHEEL'}</span>
            </button>
          </div>

          {/* Slices editor */}
          <div className="p-6 rounded-2xl jarvis-panel border border-[#789c80]/30">
            <h3 className="font-hud font-bold text-sm text-[#c9a24d] uppercase mb-3">
              Configure Wheel Slices
            </h3>
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {wheelOptions.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const updated = [...wheelOptions];
                      updated[idx] = e.target.value;
                      setWheelOptions(updated);
                    }}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[#171a1c] border border-[#789c80]/30 text-[#f3efe6] text-xs font-mono-code outline-none focus:border-[#c9a24d]"
                  />
                  {wheelOptions.length > 2 && (
                    <button
                      onClick={() => {
                        setWheelOptions(wheelOptions.filter((_, i) => i !== idx));
                      }}
                      className="p-1 text-[#9c968a] hover:text-red-400 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                setWheelOptions([...wheelOptions, `New Choice ${wheelOptions.length + 1}`]);
              }}
              className="w-full mt-3 py-2 rounded-xl bg-[#153929]/70 border border-[#789c80]/35 text-[#b6cfb9] hover:text-[#f3efe6] text-xs font-hud font-bold cursor-pointer"
            >
              + ADD SLICE
            </button>
          </div>
        </div>
      )}

      {/* 3. QUICK-FIRE FLASHCARD CHALLENGE */}
      {activeGame === 'quickfire' && (
        <div className="p-6 sm:p-10 rounded-2xl jarvis-panel border border-[#789c80]/30 text-center max-w-2xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-code text-[#c9a24d] font-bold">
              CARD {quickFireIndex + 1} OF {quickFireQuestions.length}
            </span>
            <span className="text-xs font-mono-code text-[#9c968a]">
              10-Second Warmup Challenge
            </span>
          </div>

          <div className="p-8 rounded-2xl bg-[#0b0d0e]/80 border border-[#789c80]/25 min-h-[160px] flex flex-col items-center justify-center">
            <h3 className="font-hud font-bold text-xl text-[#f3efe6]">
              {quickFireQuestions[quickFireIndex].q}
            </h3>

            {quickFireShowAnswer ? (
              <div className="mt-4 p-3 rounded-xl bg-[#153929]/70 border border-[#789c80] text-[#b6cfb9] font-hud font-bold text-base animate-in fade-in">
                Answer: {quickFireQuestions[quickFireIndex].a}
              </div>
            ) : (
              <p className="text-xs text-[#9c968a] font-mono-code mt-4">
                Think fast before revealing the answer!
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => {
                audioFX.playClick();
                setQuickFireShowAnswer(!quickFireShowAnswer);
              }}
              className="px-5 py-2.5 rounded-xl bg-[#153929]/80 hover:bg-[#1f4f39] border border-[#789c80]/40 text-[#f3efe6] font-hud text-xs font-bold cursor-pointer"
            >
              {quickFireShowAnswer ? 'HIDE ANSWER' : 'REVEAL ANSWER'}
            </button>

            <button
              onClick={() => {
                audioFX.playClick();
                setQuickFireIndex((prev) => (prev + 1) % quickFireQuestions.length);
                setQuickFireShowAnswer(false);
              }}
              className="px-5 py-2.5 rounded-xl bg-[#c9a24d] hover:bg-[#e0be6f] text-[#050507] font-hud text-xs font-bold cursor-pointer"
            >
              NEXT FLASHCARD →
            </button>
          </div>
        </div>
      )}

      {/* 4. MEMORY MATCH */}
      {activeGame === 'memory' && (
        <div className="p-4 sm:p-6 rounded-2xl jarvis-panel border border-[#789c80]/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-hud font-bold text-base text-[#c9a24d] uppercase">
                Physics &amp; Mathematics Formula Match
              </h3>
              <p className="text-xs text-[#9c968a] font-sans">
                Find matching pairs between laws, identities, and their formulas.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono-code">
              <span className="text-[#c9c2b6]">
                Moves: <strong className="text-[#f3efe6]">{moves}</strong>
              </span>
              <button
                onClick={handleResetMemory}
                className="px-3 py-1.5 rounded-lg bg-[#171a1c] border border-[#2c3339] text-[#c9c2b6] hover:text-[#f3efe6] cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {memoryCards.map((card, idx) => {
              const isFlipped = flippedIndices.includes(idx);
              const isMatched = matchedPairIds.includes(card.pairId);

              return (
                <button
                  key={card.id}
                  onClick={() => handleCardClick(idx)}
                  className={`h-24 p-2 rounded-xl border flex items-center justify-center text-center text-xs font-hud font-bold transition-all duration-300 cursor-pointer ${
                    isMatched
                      ? 'bg-[#153929]/60 border-[#789c80] text-[#b6cfb9] opacity-70'
                      : isFlipped
                      ? 'bg-[#c9a24d]/20 border-[#c9a24d] text-[#e0be6f]'
                      : 'bg-[#171a1c]/90 border-[#789c80]/25 text-transparent hover:border-[#c9a24d]/60'
                  }`}
                >
                  {isFlipped || isMatched ? card.label : '❓'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. TOPIC PICKER */}
      {activeGame === 'topic' && (
        <div className="p-8 rounded-2xl jarvis-panel border border-[#789c80]/30 text-center max-w-2xl mx-auto space-y-6">
          <h3 className="font-hud font-bold text-base text-[#c9a24d] uppercase">
            Class 11 Debate &amp; Presentation Topic Generator
          </h3>

          <div className="p-8 rounded-2xl bg-[#0b0d0e]/85 border border-[#c9a24d]/30 min-h-[140px] flex items-center justify-center">
            <h4 className="font-hud font-bold text-lg sm:text-xl text-[#f3efe6] leading-relaxed">
              &quot;{currentTopic}&quot;
            </h4>
          </div>

          <button
            onClick={() => {
              audioFX.playClick();
              const rand = DEBATE_TOPICS[Math.floor(Math.random() * DEBATE_TOPICS.length)];
              setCurrentTopic(rand);
              audioFX.playSuccess();
            }}
            className="px-8 py-3 rounded-xl bg-[#c9a24d] hover:bg-[#e0be6f] text-[#050507] font-hud text-sm font-bold transition cursor-pointer"
          >
            GENERATE NEW TOPIC
          </button>
        </div>
      )}

      {/* 6. SNAKE GAME */}
      {activeGame === 'snake' && (
        <div className="p-6 rounded-2xl jarvis-panel border border-[#789c80]/30 text-center max-w-xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-hud font-bold text-sm text-[#e0be6f] uppercase">Classic Snake Arcade</h3>
            <span className="font-mono-code text-xs text-[#c9a24d] font-bold">Score: {snakeScore}</span>
          </div>
          <div className="w-[300px] h-[300px] mx-auto bg-[#0b0d0e] border border-[#789c80]/40 relative grid grid-cols-20 grid-rows-20 rounded-xl overflow-hidden shadow-inner">
            {Array.from({ length: 20 * 20 }).map((_, idx) => {
              const x = idx % 20;
              const y = Math.floor(idx / 20);
              const isSnake = snake.some((s) => s.x === x && s.y === y);
              const isFood = snakeFood.x === x && snakeFood.y === y;
              return (
                <div
                  key={idx}
                  className={`w-full h-full ${
                    isSnake
                      ? 'bg-[#c9a24d] rounded-sm'
                      : isFood
                      ? 'bg-emerald-400 rounded-full animate-pulse'
                      : 'bg-transparent'
                  }`}
                />
              );
            })}
          </div>
          {snakeGameOver && <div className="text-red-400 font-hud text-xs font-bold">GAME OVER! Final Score: {snakeScore}</div>}
          <div className="flex items-center justify-center gap-2">
            {!snakePlaying ? (
              <button
                onClick={handleStartSnake}
                className="px-6 py-2.5 rounded-xl bg-[#c9a24d] text-[#050507] font-hud text-xs font-bold cursor-pointer"
              >
                {snakeGameOver ? 'PLAY AGAIN' : 'START SNAKE'}
              </button>
            ) : (
              <div className="text-xs font-mono-code text-[#789c80]">Use Arrow Keys on desktop or controls below</div>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 max-w-[180px] mx-auto pt-2">
            <div />
            <button onClick={() => setSnakeDir({ x: 0, y: -1 })} className="p-2 bg-[#171a1c] border border-[#789c80]/30 text-white rounded-lg cursor-pointer">⬆️</button>
            <div />
            <button onClick={() => setSnakeDir({ x: -1, y: 0 })} className="p-2 bg-[#171a1c] border border-[#789c80]/30 text-white rounded-lg cursor-pointer">⬅️</button>
            <button onClick={() => setSnakeDir({ x: 0, y: 1 })} className="p-2 bg-[#171a1c] border border-[#789c80]/30 text-white rounded-lg cursor-pointer">⬇️</button>
            <button onClick={() => setSnakeDir({ x: 1, y: 0 })} className="p-2 bg-[#171a1c] border border-[#789c80]/30 text-white rounded-lg cursor-pointer">➡️</button>
          </div>
        </div>
      )}

      {/* 7. SPACE DODGER */}
      {activeGame === 'space' && (
        <div className="p-6 rounded-2xl jarvis-panel border border-[#789c80]/30 text-center max-w-xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-hud font-bold text-sm text-[#e0be6f] uppercase">Space Dodger Arcade</h3>
            <span className="font-mono-code text-xs text-[#c9a24d] font-bold">Score: {spaceScore}</span>
          </div>
          <div className="flex justify-center">
            <canvas ref={spaceCanvasRef} width={320} height={320} className="bg-[#030812] border border-[#789c80]/40 rounded-xl shadow-inner" />
          </div>
          {spaceGameOver && <div className="text-red-400 font-hud text-xs font-bold">CRASHED! Score: {spaceScore}</div>}
          <div className="flex items-center justify-center gap-3">
            {!spacePlaying ? (
              <button
                onClick={() => {
                  audioFX.playClick();
                  setSpaceScore(0);
                  setSpaceGameOver(false);
                  setSpacePlaying(true);
                }}
                className="px-6 py-2.5 rounded-xl bg-[#c9a24d] text-[#050507] font-hud text-xs font-bold cursor-pointer"
              >
                {spaceGameOver ? 'PLAY AGAIN' : 'START SPACE DODGER'}
              </button>
            ) : (
              <div className="text-xs font-mono-code text-[#789c80]">Use A/D or Arrow Keys to dodge asteroids</div>
            )}
          </div>
        </div>
      )}

      {/* 8. BRICK BREAKER */}
      {activeGame === 'brick' && (
        <div className="p-6 rounded-2xl jarvis-panel border border-[#789c80]/30 text-center max-w-xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-hud font-bold text-sm text-[#e0be6f] uppercase">Brick Breaker Arcade</h3>
            <span className="font-mono-code text-xs text-[#c9a24d] font-bold">Status: Active</span>
          </div>
          <div className="flex justify-center">
            <canvas ref={brickCanvasRef} width={380} height={280} className="bg-[#050507] border border-[#789c80]/40 rounded-xl shadow-inner" />
          </div>
          {brickGameOver && <div className="text-red-400 font-hud text-xs font-bold">GAME OVER!</div>}
          {brickWon && <div className="text-emerald-400 font-hud text-xs font-bold">YOU WIN! ALL BRICKS CLEARED!</div>}
          <div className="flex items-center justify-center gap-3">
            {!brickPlaying && (
              <button
                onClick={() => {
                  audioFX.playClick();
                  setBrickGameOver(false);
                  setBrickWon(false);
                  setBrickPlaying(true);
                }}
                className="px-6 py-2.5 rounded-xl bg-[#c9a24d] text-[#050507] font-hud text-xs font-bold cursor-pointer"
              >
                {brickGameOver || brickWon ? 'PLAY AGAIN' : 'START BRICK BREAKER'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
