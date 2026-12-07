import fs from 'fs';

const filePath = 'backend/tests/api.test.js';
let content = fs.readFileSync(filePath, 'utf8');
content = content.replace(/vaultsphere-ai/g, 'vaultsphereai');
fs.writeFileSync(filePath, content, 'utf8');
console.log('SUCCESSFULLY REPLACED SLUGS IN api.test.js');
