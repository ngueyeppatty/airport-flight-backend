import fs from 'fs';
import path from 'path';

const LOG_DIR = path.join(process.cwd(), 'logs');
fs.mkdirSync(LOG_DIR, { recursive: true });          // creates the folder if it is missing

// flags 'a' = append: add to the end, never erase the old lines
const open = (name) => fs.createWriteStream(path.join(LOG_DIR, name), { flags: 'a' });

const appLog = open('app.log');
const errorLog = open('error.log');
export const accessLogStream = open('access.log');

const stamp = () => new Date().toISOString();

export const logInfo = (message) => {
  const line = `${stamp()} INFO  ${message}`;
  appLog.write(line + '\n');
  console.log(line);
};

export const logError = (message, err) => {
  const line = `${stamp()} ERROR ${message}${err && err.stack ? '\n' + err.stack : ''}`;
  errorLog.write(line + '\n');
  console.error(line);
};