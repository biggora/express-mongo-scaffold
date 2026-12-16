import { Command } from 'commander';
import { registerGenerateCommand } from './commands/generate.js';

const program = new Command();

program
  .name('express-mongo-scaffold')
  .description('CLI generator for Express.js + MongoDB REST API boilerplate')
  .version(__VERSION__);

registerGenerateCommand(program);

program.parse();
