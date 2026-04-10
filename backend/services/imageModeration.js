const fetch = require('node-fetch');
const FormData = require('form-data');

/**
 * Image Moderation Service using Sightengine API
 * Supported checks: nudity, wad (weapons, alcohol, drugs), offensive, face-attributes
 */
class ImageModerationService {
  /**
   * Moderate an image from a buffer
   * @param {Buffer} imageBuffer The image file buffer
   * @param {string} filename Original filename
   */
  static async moderateImage(imageBuffer, filename) {
    const apiUser = process.env.SIGHTENGINE_USER;
    const apiKey = process.env.SIGHTENGINE_KEY;

    if (!apiUser || !apiKey || apiUser.trim() === '' || apiKey.trim() === '') {
      console.warn('⚠️ Sightengine API credentials not found. Skipping image moderation.');
      return { isValid: true, status: 'skipped' };
    }

    try {
      console.log(`📸 Moderating image: ${filename} (${(imageBuffer.length / 1024).toFixed(2)} KB)`);
      
      const form = new FormData();
      // append buffer as a file
      form.append('media', imageBuffer, { filename });
      form.append('models', 'nudity-2.0,wad,offensive,text-content,face-attributes');
      form.append('api_user', apiUser);
      form.append('api_secret', apiKey);

      const response = await fetch('https://api.sightengine.com/1.0/check.json', {
        method: 'POST',
        headers: form.getHeaders(),
        body: form,
        timeout: 10000
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.warn('⚠️ Sightengine API Error:', errorData.error?.message || response.statusText);
        return { isValid: true, status: 'api_error', error: errorData.error?.message };
      }

      const data = await response.json();
      console.log('🔍 Sightengine Result:', JSON.stringify(data, null, 2));
      
      // Detailed check logic
      const issues = [];
      let isValid = true;

      // 1. Nudity Check (v2.0)
      if (data.nudity) {
        // raw, partial, sexual_display
        if (data.nudity.sexual_activity > 0.5 || data.nudity.sexual_display > 0.5 || data.nudity.erotica > 0.5) {
          isValid = false;
          issues.push('Inappropriate content (nudity) detected');
        }
      }

      // 2. Weapons, Alcohol, Drugs
      if (data.weapon > 0.5) {
        isValid = false;
        issues.push('Weapon detected');
      }
      if (data.drugs > 0.5) {
        isValid = false;
        issues.push('Drugs or drug paraphernalia detected');
      }
      if (data.alcohol > 0.8) {
        isValid = false;
        issues.push('Excessive alcohol display detected');
      }

      // 3. Offensive content
      if (data.offensive && data.offensive.prob > 0.5) {
        isValid = false;
        issues.push('Offensive or hate-related visual content detected');
      }

      // 4. Text in image (Spam/Profanity)
      if (data.text && data.text.profanity && data.text.profanity.length > 0) {
        isValid = false;
        issues.push('Offensive text detected within the image');
      }

      return {
        isValid,
        issues,
        status: 'success',
        raw: data
      };

    } catch (error) {
      console.error('💥 Sightengine Service Error:', error.message);
      return { isValid: true, status: 'error', error: error.message }; // Fallback to valid to not block users on network error
    }
  }
}

module.exports = ImageModerationService;
