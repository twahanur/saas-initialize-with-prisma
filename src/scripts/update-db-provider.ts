import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv'; // Ensure dotenv is used to load .env

dotenv.config();

const provider = process.env.DB_PROVIDER || 'mysql';

const filesToUpdate = [
  path.join(process.cwd(), 'prisma/landlord/schema/datasource.prisma'),
  path.join(process.cwd(), 'prisma/tenant/schema/datasource.prisma'),
];

console.log(`🔄 Updating Prisma datasource provider to: ${provider}`);

filesToUpdate.forEach((filePath) => {
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf-8');
    
    // Replace provider = "..." with dynamic value
    // Regex matches: provider = "something" (with optional spaces)
    const regex = /provider\s*=\s*"(.*?)"/;
    
    if (content.match(regex)) {
      content = content.replace(regex, `provider = "${provider}"`);
      fs.writeFileSync(filePath, content, 'utf-8');
      console.log(`✅ Updated ${filePath}`);
    } else {
      console.warn(`⚠️ Provider definition not found in ${filePath}`);
    }
  } else {
    console.warn(`⚠️ File not found: ${filePath}`);
  }
});
