import { motion } from 'framer-motion';

export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 bg-slate-50 dark:bg-slate-900 flex items-center justify-center z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-6"
      >
        {/* Logo */}
        <motion.div
          animate={{ 
            scale: [1, 1.1, 1],
            rotate: [0, 5, -5, 0]
          }}
          transition={{ 
            duration: 2, 
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-600 to-primary-800 
                     flex items-center justify-center shadow-glow-lg"
        >
          <span className="text-4xl font-bold text-white">D</span>
        </motion.div>

        {/* Loading text */}
        <div className="flex flex-col items-center gap-2">
          <h1 className="text-2xl font-bold gradient-text">DaffaHub</h1>
          
          {/* Loading dots */}
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                animate={{ 
                  y: [0, -8, 0],
                  opacity: [0.5, 1, 0.5]
                }}
                transition={{ 
                  duration: 0.8, 
                  repeat: Infinity,
                  delay: i * 0.15 
                }}
                className="w-2 h-2 rounded-full bg-primary-500"
              />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
