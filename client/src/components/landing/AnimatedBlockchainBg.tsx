import React from 'react';
import { motion } from 'framer-motion';

const NODES = [
  { cx: '12%', cy: '22%', r: 4, delay: 0 },
  { cx: '28%', cy: '14%', r: 3, delay: 0.4 },
  { cx: '46%', cy: '26%', r: 4, delay: 0.8 },
  { cx: '68%', cy: '16%', r: 3, delay: 0.2 },
  { cx: '86%', cy: '28%', r: 5, delay: 0.6 },
  { cx: '20%', cy: '64%', r: 4, delay: 1.0 },
  { cx: '52%', cy: '70%', r: 3, delay: 0.5 },
  { cx: '78%', cy: '62%', r: 4, delay: 0.9 },
];

export const AnimatedBlockchainBg: React.FC = () => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-grid-subtle opacity-60" />
      <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
      <div className="absolute right-0 top-10 h-[28rem] w-[28rem] rounded-full bg-cyan-500/15 blur-3xl" />
      <svg className="absolute inset-0 h-full w-full opacity-55" aria-hidden="true">
        <defs>
          <linearGradient id="meshLine" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.25" />
            <stop offset="50%" stopColor="#06B6D4" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <line x1="12%" y1="22%" x2="28%" y2="14%" stroke="url(#meshLine)" strokeWidth="1" />
        <line x1="28%" y1="14%" x2="46%" y2="26%" stroke="url(#meshLine)" strokeWidth="1" />
        <line x1="46%" y1="26%" x2="68%" y2="16%" stroke="url(#meshLine)" strokeWidth="1" />
        <line x1="68%" y1="16%" x2="86%" y2="28%" stroke="url(#meshLine)" strokeWidth="1" />
        <line x1="12%" y1="22%" x2="20%" y2="64%" stroke="url(#meshLine)" strokeWidth="1" />
        <line x1="46%" y1="26%" x2="52%" y2="70%" stroke="url(#meshLine)" strokeWidth="1" />
        <line x1="86%" y1="28%" x2="78%" y2="62%" stroke="url(#meshLine)" strokeWidth="1" />
        <line x1="20%" y1="64%" x2="52%" y2="70%" stroke="url(#meshLine)" strokeWidth="1" />
        <line x1="52%" y1="70%" x2="78%" y2="62%" stroke="url(#meshLine)" strokeWidth="1" />
        {NODES.map((node, index) => (
          <motion.circle
            key={index}
            cx={node.cx}
            cy={node.cy}
            r={node.r}
            fill="#38BDF8"
            animate={{ opacity: [0.3, 0.95, 0.3], scale: [1, 1.3, 1] }}
            transition={{
              duration: 4.2,
              repeat: Infinity,
              delay: node.delay,
              ease: 'easeInOut',
            }}
          />
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-navy-900 to-transparent" />
    </div>
  );
};
