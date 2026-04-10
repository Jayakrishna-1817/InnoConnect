const natural = require('natural');
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

async function trainModel() {
  console.log('🚀 Starting ML Moderation Training with REAL dataset...');

  const dataPath = path.join(__dirname, '../data/real_toxic_dataset.csv');
  const modelPath = path.join(__dirname, '../models/moderation_classifier.json');

  if (!fs.existsSync(dataPath)) {
    console.error('❌ Real dataset not found at:', dataPath);
    console.log('💡 Run "node scripts/download-dataset.js" first.');
    process.exit(1);
  }

  console.log('📊 Loading and parsing CSV data...');
  const fileContent = fs.readFileSync(dataPath);

  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true
  });

  console.log(`✅ Loaded ${records.length} records.`);

  const classifier = new natural.BayesClassifier();


  console.log('⏳ Adding documents and training...');
  
  // We sample 5,000 records for speed and memory efficiency in Node.js
  const sampleSize = Math.min(records.length, 5000);
  const shuffled = records.sort(() => 0.5 - Math.random());
  const sampled = shuffled.slice(0, sampleSize);

  sampled.forEach((row, index) => {
    let label = 'clean';
    if (row.class === '0') label = 'identity_hate';
    else if (row.class === '1') label = 'toxic';
    
    // row.tweet is the text column in this dataset
    classifier.addDocument(row.tweet, label);
    
    if ((index + 1) % 1000 === 0) {
      console.log(`   - Processed ${index + 1} samples...`);
    }
  });

  console.log('🧠 Training classifier (this may take a moment)...');
  classifier.train();

  console.log('💾 Saving model to:', modelPath);
  
  // Create models directory if it doesn't exist
  const modelsDir = path.dirname(modelPath);
  if (!fs.existsSync(modelsDir)) {
    fs.mkdirSync(modelsDir, { recursive: true });
  }

  classifier.save(modelPath, (err) => {
    if (err) {
      console.error('❌ Failed to save model:', err);
      process.exit(1);
    }
    console.log('✅ Real-data Model saved successfully!');
    
    // Verification test
    console.log('\n🔍 Testing real-data classifier:');
    const testSamples = [
      'This is a wonderful innovation for the community.',
      'I hate you and your entire family, you disgusting freak.',
      'Shut up and get out of here, loser.',
      'We should build a bridge between the two buildings.',
      'You are a piece of trash.'
    ];

    testSamples.forEach(text => {
      const label = classifier.classify(text);
      console.log(`- Input: "${text}"`);
      console.log(`  Output: [${label}]\n`);
    });
  });
}

trainModel().catch(err => {
  console.error('💥 Fatal Training Error:', err);
});
