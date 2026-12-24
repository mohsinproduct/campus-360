import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const RAW_DIR = 'content/raw';
const OUT_DIR = 'content/processed';

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const file of fs.readdirSync(RAW_DIR)) {
    if (!/\.(jpe?g|png)$/i.test(file)) continue;
    const id = path.parse(file).name.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const out = path.join(OUT_DIR, `${id}.jpg`);

    await sharp(path.join(RAW_DIR, file))
     
    .resize(6144, 3072, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 88, mozjpeg: true })
    .withMetadata()
    .toFile(out);
    

    const mb = (fs.statSync(out).size / (1024 * 1024)).toFixed(2);
    console.log(`Processed ${id}.jpg -> ${mb} MB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});