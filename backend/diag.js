try {
  console.log('Testing compromise...');
  require('compromise');
  console.log('Testing natural...');
  require('natural');
  console.log('Testing sentiment...');
  require('sentiment');
  console.log('Testing bad-words...');
  require('bad-words');
  console.log('Testing node-fetch...');
  require('node-fetch');
  console.log('All dependencies loaded successfully.');
} catch (err) {
  console.error('Error loading dependencies:', err);
}
