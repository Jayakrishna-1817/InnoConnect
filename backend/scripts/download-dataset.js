const https = require('https');
const fs = require('fs');
const path = require('path');

const DATASET_URL = 'https://raw.githubusercontent.com/t-davidson/hate-speech-and-offensive-language/master/data/labeled_data.csv';
const TARGET_PATH = path.join(__dirname, '../data/real_toxic_dataset.csv');

/**
 * Downloads a real dataset from a mirror link for training.
 */
function downloadDataset() {
  console.log('🌐 Fetching real dataset from mirror...');
  console.log(`🔗 URL: ${DATASET_URL}`);

  const file = fs.createWriteStream(TARGET_PATH);
  
  https.get(DATASET_URL, (response) => {
    if (response.statusCode !== 200) {
      console.error(`❌ Failed to download: HTTP ${response.statusCode}`);
      return;
    }

    response.pipe(file);

    file.on('finish', () => {
      file.close();
      console.log('✅ Dataset downloaded successfully to:', TARGET_PATH);
      console.log('📊 File size:', fs.statSync(TARGET_PATH).size, 'bytes');
    });
  }).on('error', (err) => {
    fs.unlink(TARGET_PATH, () => {});
    console.error('❌ Download error:', err.message);
  });
}

downloadDataset();
