import { execSync } from 'child_process';
import { rmSync } from 'fs';

const run = (cmd) => execSync(cmd, { stdio: 'inherit' });

console.log('🧹 Limpando dist...');
rmSync('dist', { recursive: true, force: true });

console.log('📦 Compilando TypeScript...');
run('tsc -p tsconfig.build.json');

console.log('🔗 Resolvendo path aliases (@/)...');
run('tsc-alias -p tsconfig.build.json');

console.log('\n✅ Build concluído! Saída em ./dist\n');
