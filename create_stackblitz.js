import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getFiles(dir, filesList = {}) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        if (file === 'node_modules' || file === 'dist' || file === '.git' || file === 'package-lock.json' || file === 'dev_server.log' || file === 'create_stackblitz.js') continue;
        
        const filePath = path.join(dir, file);
        if (fs.statSync(filePath).isDirectory()) {
            getFiles(filePath, filesList);
        } else {
            const relativePath = path.relative(__dirname, filePath);
            try {
                filesList[relativePath] = fs.readFileSync(filePath, 'utf-8');
            } catch(e) {}
        }
    }
    return filesList;
}

const filesList = getFiles(__dirname);
const formParams = new URLSearchParams();
for (const [path, content] of Object.entries(filesList)) {
    formParams.append(`project[files][${path}]`, content);
}
formParams.append('project[template]', 'node');
formParams.append('project[title]', 'Gwangju Bus Dashboard');
formParams.append('project[description]', 'Vite React Tailwind Dashboard');

fs.writeFileSync('stackblitz_payload.txt', formParams.toString());
console.log('Payload created.');
