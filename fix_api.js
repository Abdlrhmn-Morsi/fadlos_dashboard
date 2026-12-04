import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const files = [
    'src/features/products/api/products.api.ts',
    'src/features/categories/api/categories.api.ts',
    'src/features/addons/api/addons.api.ts'
];
files.forEach(file => {
    const filePath = fileURLToPath(new URL(file, import.meta.url));
    let content = fs.readFileSync(filePath, 'utf8');
    content = content.replace(/headers: \{\s*'Content-Type': 'multipart\/form-data',\s*\}/g, "headers: data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {}");
    fs.writeFileSync(filePath, content);
});
console.log('Fixed APIs');
