import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
      setTimeout(onComplete, 500); // Wait for exit animation
    }, 3000); // Show splash for 3 seconds

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {showSplash && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.1 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[9999]"
          style={{ 
            width: '100vw', 
            height: '100vh',
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)'
          }}
        >
          {/* Animated background elements */}
          {/* Moving fireworks */}
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={`firework-${i}`}
              className="absolute"
              style={{
                left: `${20 + i * 15}%`,
                top: `${10 + i * 10}%`,
              }}
              animate={{
                scale: [0, 1.5, 0],
                opacity: [0, 1, 0],
                rotate: [0, 360],
              }}
              transition={{
                duration: 2 + Math.random() * 2,
                delay: i * 0.8,
                repeat: Infinity,
                ease: "easeOut"
              }}
            >
              <svg width="100" height="100" viewBox="0 0 100 100">
                <g>
                  {[...Array(12)].map((_, j) => (
                    <line
                      key={j}
                      x1="50"
                      y1="50"
                      x2={50 + 30 * Math.cos((j * 30) * Math.PI / 180)}
                      y2={50 + 30 * Math.sin((j * 30) * Math.PI / 180)}
                      stroke="#FFD700"
                      strokeWidth="2"
                      opacity="0.8"
                    />
                  ))}
                </g>
              </svg>
            </motion.div>
          ))}

          {/* Floating bokeh particles */}
          {[...Array(25)].map((_, i) => (
            <motion.div
              key={`bokeh-${i}`}
              className="absolute rounded-full"
              style={{
                width: `${10 + Math.random() * 30}px`,
                height: `${10 + Math.random() * 30}px`,
                background: ['#FFD700', '#FFA500', '#FF6B35', '#4ECDC4', '#45B7D1'][Math.floor(Math.random() * 5)],
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                filter: 'blur(2px)',
                opacity: 0.6,
              }}
              animate={{
                y: [0, -50, 0],
                x: [0, Math.random() * 100 - 50, 0],
                opacity: [0.3, 0.8, 0.3],
                scale: [0.8, 1.2, 0.8],
              }}
              transition={{
                duration: 4 + Math.random() * 4,
                delay: Math.random() * 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            />
          ))}

          {/* Sparkling stars */}
          {[...Array(15)].map((_, i) => (
            <motion.div
              key={`star-${i}`}
              className="absolute"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                opacity: [0, 1, 0],
                scale: [0.5, 1.5, 0.5],
                rotate: [0, 180, 360],
              }}
              transition={{
                duration: 2 + Math.random() * 2,
                delay: Math.random() * 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <svg width="20" height="20" viewBox="0 0 20 20">
                <path
                  d="M10,0 L12,8 L20,10 L12,12 L10,20 L8,12 L0,10 L8,8 Z"
                  fill="#FFFFFF"
                  opacity="0.8"
                />
              </svg>
            </motion.div>
          ))}

          {/* Central main popper and content */}
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.5, duration: 1, ease: "easeOut" }}
              className="flex flex-col items-center text-center"
            >
              <motion.div
                className="mb-8"
                animate={{ 
                  scale: [1, 1.1, 1],
                  rotate: [0, 5, -5, 0]
                }}
                transition={{ 
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                <svg 
                  width="320" 
                  height="320" 
                  viewBox="0 0 200 200" 
                  className="w-64 h-64 md:w-80 md:h-80"
                >
                  {/* Main popper cone */}
                  <path 
                    d="M40 160 L100 40 L160 160 Z" 
                    fill="#FFB347" 
                    stroke="#FF8C00" 
                    strokeWidth="3"
                  />
                  <path 
                    d="M50 150 L100 60 L150 150 Z" 
                    fill="#FFD700"
                  />
                  {/* Opening */}
                  <ellipse cx="100" cy="50" rx="25" ry="8" fill="#8B4513" />
                  
                  {/* Celebration elements bursting out */}
                  <g>
                    {/* Stars */}
                    <circle cx="60" cy="30" r="4" fill="#FF69B4" />
                    <circle cx="140" cy="20" r="3" fill="#00CED1" />
                    <circle cx="100" cy="15" r="4" fill="#FFD700" />
                    <circle cx="170" cy="40" r="2" fill="#FF69B4" />
                    <circle cx="30" cy="50" r="3" fill="#00CED1" />
                    <circle cx="180" cy="60" r="2" fill="#9370DB" />
                    <circle cx="20" cy="70" r="2" fill="#FFD700" />
                    
                    {/* Streamers */}
                    <path 
                      d="M80 30 Q85 10 90 30 Q95 10 100 30 Q105 10 110 30 Q115 10 120 30" 
                      stroke="#FF69B4" 
                      strokeWidth="3" 
                      fill="none"
                    />
                    <path 
                      d="M70 40 Q75 20 80 40 Q85 20 90 40 Q95 20 100 40" 
                      stroke="#00CED1" 
                      strokeWidth="3" 
                      fill="none"
                    />
                    <path 
                      d="M110 40 Q115 20 120 40 Q125 20 130 40 Q135 20 140 40" 
                      stroke="#9370DB" 
                      strokeWidth="3" 
                      fill="none"
                    />
                    
                    {/* Confetti pieces */}
                    <rect x="50" y="25" width="4" height="4" fill="#FF69B4" transform="rotate(45 52 27)" />
                    <rect x="150" y="35" width="3" height="3" fill="#00CED1" transform="rotate(30 151.5 36.5)" />
                    <rect x="75" y="20" width="3" height="3" fill="#FFD700" transform="rotate(60 76.5 21.5)" />
                    <rect x="125" y="25" width="4" height="4" fill="#9370DB" transform="rotate(15 127 27)" />
                  </g>
                </svg>
              </motion.div>
              
              <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.2, duration: 0.8 }}
                className="text-center"
              >
                <h1 className="text-5xl md:text-7xl font-bold text-[#3350a3] mb-4 drop-shadow-lg">
                  Welcome to Relai
                </h1>
                <p className="text-xl md:text-2xl text-gray-700 font-medium">
                  Your journey to the right home starts here
                </p>
              </motion.div>
            </motion.div>
          </div>

          {/* Confetti particles */}
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={`confetti-${i}`}
              className="absolute w-3 h-3 rounded-full"
              style={{
                backgroundColor: ['#3350a3', '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57'][i % 6],
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                y: [0, -50, 0],
                x: [0, Math.random() * 100 - 50],
                opacity: [0, 1, 0],
                scale: [0, 1, 0],
                rotate: [0, 360],
              }}
              transition={{
                duration: 3 + Math.random() * 2,
                delay: Math.random() * 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}