import React from 'react';

const STACK_GROUPS = [
  {
    category: 'Blockchain & Web3',
    items: [
      'Solidity 0.8.24',
      'OpenZeppelin v5',
      'Hardhat',
      'Web3.js v4',
      'MetaMask',
      'Ethereum Sepolia',
    ],
  },
  {
    category: 'Frontend SaaS UI',
    items: [
      'React 18',
      'TypeScript',
      'Vite',
      'Tailwind CSS',
      'Framer Motion',
      'React Hook Form + Zod',
    ],
  },
  {
    category: 'Backend & Storage',
    items: [
      'Node.js',
      'Express.js',
      'MongoDB Atlas',
      'Pinata IPFS API',
      'PDFKit + QRCode',
      'JWT + bcrypt',
    ],
  },
  {
    category: 'Quality & Testing',
    items: [
      'Mocha + Chai',
      'Jest + Supertest',
      'Vitest',
      'Playwright E2E',
      'ESLint + Prettier',
      'GitHub Actions',
    ],
  },
];

export const TechStackSection: React.FC = () => {
  return (
    <section id="tech-stack" className="border-t border-slate-800/70 bg-navy-950/60 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Production Architecture
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
            Modern Full-Stack Web3 Engineering
          </h2>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STACK_GROUPS.map((group) => (
            <div key={group.category} className="glass-card rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-white">{group.category}</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {group.items.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-lg border border-slate-700/80 bg-navy-900 px-2.5 py-1 text-xs font-medium text-slate-300"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
