const nlp = require('compromise');
const natural = require('natural');
const sentiment = require('sentiment');
const Filter = require('bad-words');
const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

const sentimentAnalyzer = new sentiment();
const tokenizer = new natural.WordTokenizer();
const TfIdf = natural.TfIdf;
const JaroWinklerDistance = natural.JaroWinklerDistance;
const NGrams = natural.NGrams;
const profanityFilter = new Filter();

const spamWords = [
  'spam', 'scam', 'click here', 'buy now', 'limited offer',
  'act now', 'call now', 'free money', 'viagra', 'casino',
  'lottery', 'prize', 'discount', 'offer expires', 'limited time',
  'order now', 'exclusive deal'
];
profanityFilter.addWords(...spamWords);

const COMMON_WORDS = new Set([
  'the','be','to','of','and','a','in','that','have','i','it','for','not','on',
  'with','he','as','you','do','at','this','but','his','by','from','they','we',
  'say','her','she','or','an','will','my','one','all','would','there','their',
  'what','so','up','out','if','about','who','get','which','go','me','when',
  'make','can','like','time','no','just','him','know','take','people','into',
  'year','your','good','some','could','them','see','other','than','then','now',
  'look','only','come','its','over','think','also','back','after','use','two',
  'how','our','work','first','well','way','even','new','want','because','any',
  'these','give','day','most','us','great','idea','should','need','system',
  'help','try','change','create','build','improve','develop','design','plan',
  'process','product','service','customer','market','data','technology','team',
  'problem','solution','approach','strategy','implement','feature','user',
  'business','project','manage','support','quality','performance','cost',
  'value','experience','community','platform','application','software','app',
  'mobile','web','cloud','digital','innovation','research','analysis','model',
  'learning','machine','artificial','intelligence','algorithm','network',
  'security','privacy','interface','database','server','api','code','test',
  'deploy','monitor','scale','optimize','integrate','automate','feedback',
  'review','update','version','release','bug','fix','issue','error','debug',
  'function','class','method','variable','object','array','string','number',
  'boolean','null','undefined','return','import','export','module','package',
  'install','run','build','start','stop','config','environment','production',
  'development','staging','local','remote','push','pull','merge','branch',
  'commit','repository','workflow','pipeline','continuous','delivery',
  'better','more','very','really','much','many','every','each','both','few',
  'several','own','same','different','such','still','another','next','last',
  'long','right','left','high','low','old','young','big','small','large',
  'may','might','must','shall','being','been','has','had','was','were','are',
  'is','am','does','did','done','doing','made','let','put','got','keep',
  'set','find','here','thing','place','part','where','why','while','world',
  'life','hand','home','under','water','keep','never','always','off','between',
  'too','before','through','down','own','open','close','end','begin','since',
  'during','without','within','against','along','across','behind','around',
  'among','above','below','real','best','sure','able','point','form','kind',
  'start','move','show','play','live','feel','high','might','turn','ask',
  'read','question','answer','learn','study','teach','school','education',
  'student','class','course','training','program','skill','knowledge','book',
  'write','think','believe','understand','consider','expect','suggest',
  'recommend','propose','offer','provide','include','involve','require',
  'allow','enable','ensure','achieve','maintain','reduce','increase',
  'company','organization','group','member','role','position','level',
  'department','office','meeting','report','presentation','document',
  'information','detail','example','result','success','failure','challenge',
  'opportunity','risk','benefit','advantage','disadvantage','option',
  'alternative','choice','decision','action','step','phase','stage'
]);

// ─── Toxicity / harassment patterns ──────────────────────────────────────────
const TOXICITY_PATTERNS = [
  /\b(kill\s+(you|yourself|him|her|them))\b/gi,
  /\b(die|dying|death\s+threat)\b/gi,
  /\b(hate\s+(you|him|her|them|this))\b/gi,
  /\b(stupid|idiot|moron|dumb|retard|loser)\b/gi,
  /\b(shut\s*up|go\s+away|get\s+lost|piss\s+off)\b/gi,
  /\b(worthless|pathetic|disgusting|trash|garbage)\b/gi,
  /\b(threat(en)?|attack|destroy|hurt|harm|punch|beat)\b/gi,
  /\b(racist|sexist|bigot)\b/gi,
  /\b(ugly|fat|skinny)\s+(person|people|guy|girl|man|woman)/gi,
];

// ─── Load ML Classifier ──────────────────────────────────────────────────────
const classifierPath = path.join(__dirname, '../models/moderation_classifier.json');
let mlClassifier = null;

if (fs.existsSync(classifierPath)) {
  try {
    natural.BayesClassifier.load(classifierPath, null, (err, classifier) => {
      if (err) {
        console.error('⚠️ Failed to load ML Moderation Model:', err.message);
      } else {
        mlClassifier = classifier;
        console.log('✅ ML Moderation Model loaded successfully');
      }
    });
  } catch (error) {
    console.error('⚠️ Error initializing ML Classifier:', error.message);
  }
} else {
  console.warn('⚠️ ML Moderation Model not found. Run "npm run train" to generate it.');
}

// ─── Grammar correction via LanguageTool API ─────────────────────────────────

async function correctGrammar(text) {
  try {
    const params = new URLSearchParams();
    params.append('text', text);
    params.append('language', 'en-US');
    params.append('enabledOnly', 'false');

    const response = await fetch('https://api.languagetool.org/v2/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      timeout: 8000
    });

    if (!response.ok) {
      console.warn(`⚠️ LanguageTool API returned ${response.status}, using local fallback`);
      return { corrected: localGrammarFix(text), corrections: [] };
    }

    const data = await response.json();
    let corrected = text;
    const corrections = [];
    let gibberishLength = 0;

    if (data.matches && data.matches.length > 0) {
      const sortedMatches = [...data.matches].sort((a, b) => b.offset - a.offset);
      for (const match of sortedMatches) {
        // Track possible gibberish (Spelling mistakes)
        if (match.rule?.id === 'MORFOLOGIK_RULE_EN_US' || match.rule?.category?.id === 'TYPOS') {
          gibberishLength += match.length;
        }

        if (match.replacements && match.replacements.length > 0) {
          const replacement = match.replacements[0].value;
          const start = match.offset;
          const end = start + match.length;
          corrections.push({
            original: corrected.substring(start, end),
            suggestion: replacement,
            rule: match.rule?.id || 'unknown',
            message: match.message
          });
          corrected = corrected.substring(0, start) + replacement + corrected.substring(end);
        }
      }
    }

    const errorRatio = text.length > 0 ? gibberishLength / text.length : 0;
    corrected = localGrammarFix(corrected);
    console.log(`📝 Grammar: ${corrections.length} correction(s), Error Ratio: ${errorRatio.toFixed(2)}`);
    return { corrected, corrections, errorRatio };

  } catch (error) {
    console.warn('⚠️ LanguageTool API error, using local fallback:', error.message);
    return { corrected: localGrammarFix(text), corrections: [] };
  }
}

function localGrammarFix(text) {
  let fixed = text
    .replace(/\s+/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/([.,!?;:])([A-Za-z])/g, '$1 $2')
    .replace(/([!?.]){2,}/g, '$1')
    .trim();

  fixed = fixed.replace(/(^\s*|[.!?]\s+)([a-z])/g, (match, p1, p2) => {
    return p1 + p2.toUpperCase();
  });
  fixed = fixed.replace(/\bi\b/g, 'I');
  fixed = fixed.replace(/\bi('m|'ll|'d|'ve)\b/gi, (match) => 'I' + match.slice(1));

  if (fixed.length > 0 && !/[.!?]$/.test(fixed)) {
    fixed += '.';
  }

  return fixed;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  ContentModerationService  –  Enhanced NLP Pipeline v2.0
// ═══════════════════════════════════════════════════════════════════════════════

class ContentModerationService {

  // ─── ML Classification ───────────────────────────────────────────────────

  /**
   * Classify text using the trained Bayes Classifier.
   */
  static classifyNLP(text) {
    if (!mlClassifier) return { label: 'unknown', confidence: 0 };

    const label = mlClassifier.classify(text);
    const classifications = mlClassifier.getClassifications(text);
    const topScore = classifications.find(c => c.label === label)?.value || 0;

    return { label, confidence: topScore };
  }

  /**
   * Google Perspective API Integration for professional moderation
   */
  static async checkPerspectiveToxicity(text) {
    const apiKey = process.env.PERSPECTIVE_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      return { isToxic: false, score: 0, error: 'No API key provided' };
    }

    try {
      const url = `https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze?key=${apiKey}`;
      const payload = {
        comment: { text },
        languages: ["en"],
        requestedAttributes: {
          TOXICITY: {},
          SEVERE_TOXICITY: {},
          IDENTITY_ATTACK: {},
          INSULT: {},
          PROFANITY: {},
          THREAT: {}
        }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        timeout: 8000
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.warn('⚠️ Perspective API Error:', errorData.error?.message || response.statusText);
        return { isToxic: false, score: 0, error: errorData.error?.message };
      }

      const data = await response.json();
      const scores = data.attributeScores;
      
      // Get scores for core attributes
      const toxicity = scores.TOXICITY?.summaryScore?.value || 0;
      const severeToxicity = scores.SEVERE_TOXICITY?.summaryScore?.value || 0;
      const insult = scores.INSULT?.summaryScore?.value || 0;
      const identityAttack = scores.IDENTITY_ATTACK?.summaryScore?.value || 0;
      const threat = scores.THREAT?.summaryScore?.value || 0;
      
      // Calculate a combined score
      const maxScore = Math.max(toxicity, severeToxicity, insult, identityAttack, threat);
      
      return {
        isToxic: maxScore > 0.7, // Threshold: 0.70 (Standard for toxicity)
        score: maxScore,
        detailedScores: {
          toxicity,
          severeToxicity,
          insult,
          identityAttack,
          threat
        }
      };
    } catch (error) {
      console.warn('⚠️ Perspective API Fetch Error:', error.message);
      return { isToxic: false, score: 0, error: error.message };
    }
  }

  // ─── 1. Advanced Gibberish Detection ──────────────────────────────────────

  /**
   * Calculate Shannon entropy of a string.
   * Gibberish tends to have very high or very low entropy.
   */
  static calculateEntropy(text) {
    const freq = {};
    const len = text.length;
    for (const ch of text.toLowerCase()) {
      freq[ch] = (freq[ch] || 0) + 1;
    }
    let entropy = 0;
    for (const ch in freq) {
      const p = freq[ch] / len;
      entropy -= p * Math.log2(p);
    }
    return entropy;
  }

  /**
   * Check dictionary coverage – how many words are in the common-words set.
   */
  static dictionaryCoverage(text) {
    const words = tokenizer.tokenize(text.toLowerCase());
    if (words.length === 0) return 0;
    const found = words.filter(w => COMMON_WORDS.has(w));
    return found.length / words.length;
  }

  /**
   * N-gram plausibility – checks whether bigrams look like real English.
   * Real English has certain recurring bigrams; random text does not.
   */
  static ngramPlausibility(text) {
    const commonBigrams = new Set([
      'th','he','in','er','an','re','on','at','en','nd','ti','es','or','te',
      'of','ed','is','it','al','ar','st','to','nt','ng','se','ha','as','ou',
      'io','le','ve','co','me','de','hi','ri','ro','ic','ne','ea','ra','ce',
      'li','ch','ll','be','ma','si','om','ur'
    ]);

    const clean = text.toLowerCase().replace(/[^a-z]/g, '');
    if (clean.length < 4) return 0;

    const bigrams = NGrams.bigrams(clean.split('')).map(bg => bg.join(''));
    if (bigrams.length === 0) return 0;

    const hits = bigrams.filter(bg => commonBigrams.has(bg)).length;
    return hits / bigrams.length;
  }

  /**
   * Combined meaningfulness check using multiple ML / NLP techniques.
   */
  static checkMeaningfulness(text) {
    const reasons = [];
    let score = 100;

    // 1. Length check
    const wordCount = text.trim().split(/\s+/).length;
    if (wordCount < 2) {
      score -= 75;
      reasons.push('Text too short (minimum 1 word requirement failed)');
    } else if (wordCount < 3) {
      score -= 30; // Softened penalty for 2-word comments
      reasons.push('Short comment (2 words) - slightly penalized');
    }
    if (wordCount > 500) {
      score -= 20;
      reasons.push('Text unusually long');
    }

    // 2. Repeated characters (e.g. "aaaaaaa")
    if (/(.)\1{4,}/g.test(text)) {
      score -= 30;
      reasons.push('Contains repeated characters');
    }

    // 3. Entropy check
    const entropy = this.calculateEntropy(text);
    if (text.length > 5) {
      if (entropy < 2.0) {
        score -= 25;
        reasons.push('Very low text entropy (repetitive content)');
      } else if (entropy > 4.5) {
        score -= 20;
        reasons.push('Very high text entropy (random characters)');
      }
    }

    // 4. N-gram plausibility
    const ngramScore = this.ngramPlausibility(text);
    if (text.length > 10 && ngramScore < 0.15) {
      score -= 30;
      reasons.push('Character patterns do not resemble natural language');
    }

    // 5. Dictionary coverage
    const coverage = this.dictionaryCoverage(text);
    if (wordCount > 2 && coverage < 0.25) {
      score -= 25;
      reasons.push('Most words not found in common dictionary');
    }

    // 6. Vowel ratio (kept but softened)
    const vowels = text.match(/[aeiou]/gi) || [];
    const consonants = text.match(/[bcdfghjklmnpqrstvwxyz]/gi) || [];
    const totalLetters = vowels.length + consonants.length;
    if (totalLetters > 0) {
      const vowelRatio = vowels.length / totalLetters;
      if (vowelRatio < 0.10 || vowelRatio > 0.80) {
        score -= 15;
        reasons.push('Unusual vowel/consonant ratio');
      }
    }

    // 7. Excessive special characters
    const specialChars = text.match(/[^a-zA-Z0-9\s.,!?'-]/g) || [];
    if (text.length > 0 && specialChars.length / text.length > 0.3) {
      score -= 30;
      reasons.push('Too many special characters');
    }

    // 8. NLP – extract entities / topics
    const doc = nlp(text);
    const topics = doc.topics().out('array');
    const verbs = doc.verbs().out('array');
    const nouns = doc.nouns().out('array');

    if (topics.length === 0 && verbs.length === 0 && nouns.length === 0) {
      score -= (wordCount < 5) ? 15 : 35; // Softer penalty for short but potentially valid comments
      reasons.push('No identifiable topics or meaningful content');
    }

    // 9. Sentiment – completely neutral text with zero words detected
    const sentimentResult = sentimentAnalyzer.analyze(text);
    if (sentimentResult.words && sentimentResult.words.length === 0) {
      score -= 10;
      reasons.push('No emotional or meaningful words detected');
    }

    // 10. Spam patterns
    const spamPatterns = [
      /^[a-z]{1,3}$/i,
      /^\d+$/,
      /^[!@#$%^&*()]+$/,
      /^(.)\1+$/,
    ];
    if (spamPatterns.some(p => p.test(text.trim()))) {
      score -= 60;
      reasons.push('Matches spam pattern');
    }

    // 11. Minimum meaningful words (> 1 char, contains letters)
    const meaningfulWords = text.split(/\s+/).filter(w => w.length > 1 && /[a-zA-Z]/.test(w));
    if (meaningfulWords.length < 1) {
      score -= 60;
      reasons.push('No meaningful words detected');
    } else if (meaningfulWords.length < 2) {
      score -= 25; // Softened penalty for 1 meaningful word
      reasons.push('Only one meaningful word detected');
    }

    return {
      isMeaningful: score >= 40,
      score: Math.max(0, score),
      reasons
    };
  }

  // ─── 2. Toxicity & Harassment Detection ───────────────────────────────────

  /**
   * Detect toxic, aggressive, or harassing content.
   */
  static checkToxicity(text) {
    const issues = [];
    let toxicityScore = 0;

    // Pattern-based toxicity
    for (const pattern of TOXICITY_PATTERNS) {
      // Reset regex lastIndex since they are global
      pattern.lastIndex = 0;
      if (pattern.test(text)) {
        toxicityScore += 25;
        issues.push('Contains toxic or aggressive language');
        break; // One match is enough from patterns
      }
    }

    // ALL CAPS aggression (> 60% uppercase in text > 10 chars)
    if (text.length > 10) {
      const upperCount = (text.match(/[A-Z]/g) || []).length;
      const letterCount = (text.match(/[a-zA-Z]/g) || []).length;
      if (letterCount > 0 && upperCount / letterCount > 0.6) {
        toxicityScore += 20;
        issues.push('Excessive use of capital letters (aggressive tone)');
      }
    }

    // Heavy negative sentiment
    const sentimentResult = sentimentAnalyzer.analyze(text);
    if (sentimentResult.comparative < -0.5) {
      toxicityScore += 15;
      issues.push('Highly negative sentiment detected');
    }
    if (sentimentResult.comparative < -1.0) {
      toxicityScore += 15;
      issues.push('Extremely negative / hostile tone');
    }

    return {
      isToxic: toxicityScore >= 25,
      toxicityScore,
      issues
    };
  }

  // ─── 3. Profanity Filter ──────────────────────────────────────────────────

  static checkProfanity(text) {
    const isProfane = profanityFilter.isProfane(text);
    const cleaned = profanityFilter.clean(text);
    return { isClean: !isProfane, cleanedText: cleaned };
  }

  // ─── 4. Spam Detection ────────────────────────────────────────────────────

  static checkSpam(text) {
    const lowerText = text.toLowerCase();
    const spamPatterns = [
      /\b(buy now|click here|limited time|act now|free money|winner|prize)\b/gi,
      /\b(viagra|casino|lottery|inheritance|prince|nigeria)\b/gi,
      /(http:\/\/|https:\/\/|www\.)/gi,
      /\b[A-Z]{10,}\b/g,
      /(.)\1{5,}/g,
    ];

    let spamScore = 0;
    spamPatterns.forEach(pattern => {
      pattern.lastIndex = 0;
      if (pattern.test(text)) spamScore++;
    });

    const excessiveSpecial = (text.match(/[!@#$%^&*()]{3,}/g) || []).length;
    if (excessiveSpecial > 2) spamScore++;

    const words = tokenizer.tokenize(lowerText);
    const uniqueWords = new Set(words);
    if (words.length > 10 && uniqueWords.size / words.length < 0.5) {
      spamScore++;
    }

    // Emoji spam
    const emojiCount = (text.match(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu) || []).length;
    if (emojiCount > 5) spamScore++;

    return { isSpam: spamScore >= 2, spamScore };
  }

  // ─── 5. Quality Check ─────────────────────────────────────────────────────

  static checkQuality(text) {
    if (text.length < 10) {
      return { isQualityContent: false, qualityScore: 0, reason: 'Content too short (min 10 characters)' };
    }
    if (text.length > 2000) {
      return { isQualityContent: false, qualityScore: 20, reason: 'Content too long (max 2000 characters)' };
    }

    const doc = nlp(text);
    const nouns = doc.nouns().out('array');
    const verbs = doc.verbs().out('array');

    if (nouns.length === 0 && verbs.length === 0) {
      return { isQualityContent: false, qualityScore: 10, reason: 'Content lacks meaningful words' };
    }

    const words = tokenizer.tokenize(text);
    if (words.length === 0) {
      return { isQualityContent: false, qualityScore: 0, reason: 'No valid words detected' };
    }

    // Quality score based on structure
    let qualityScore = 50;
    if (text.length >= 50 && text.length <= 500) qualityScore += 20;
    else if (text.length > 20) qualityScore += 10;

    const uniqueWords = new Set(words.map(w => w.toLowerCase()));
    const diversity = uniqueWords.size / words.length;
    qualityScore += Math.min(20, diversity * 40);

    const sentences = doc.sentences().out('array');
    if (sentences.length > 0 && sentences.length <= 10) qualityScore += 10;

    qualityScore = Math.min(100, Math.max(0, Math.round(qualityScore)));

    return { isQualityContent: true, qualityScore, reason: 'Content is valid' };
  }

  // ─── 6. Contextual Relevance (TF-IDF) ────────────────────────────────────

  /**
   * Check how relevant an idea is to the post description using TF-IDF
   * plus semantic topic matching via compromise NLP.
   */
  static checkRelevance(ideaText, problemDescription) {
    if (!problemDescription || problemDescription.trim().length === 0) {
      return { isRelevant: true, relevanceScore: 70, commonTerms: [] };
    }

    const tfidf = new TfIdf();
    tfidf.addDocument(problemDescription);
    tfidf.addDocument(ideaText);

    // Token-level overlap
    const stopwords = new Set(['the','a','an','is','are','was','were','be','been',
      'being','have','has','had','do','does','did','will','would','could','should',
      'may','might','shall','can','to','of','in','for','on','with','at','by','from',
      'as','into','through','during','before','after','above','below','between',
      'out','off','over','under','again','further','then','once','and','but','or',
      'nor','not','so','very','just','also','this','that','these','those','it','its']);

    const problemTerms = tokenizer.tokenize(problemDescription.toLowerCase())
      .filter(t => t.length > 2 && !stopwords.has(t));
    const ideaTerms = tokenizer.tokenize(ideaText.toLowerCase())
      .filter(t => t.length > 2 && !stopwords.has(t));

    const commonTerms = [...new Set(problemTerms.filter(t => ideaTerms.includes(t)))];
    const termOverlap = commonTerms.length / Math.max(problemTerms.length, 1);

    // NLP topic matching
    const problemDoc = nlp(problemDescription);
    const ideaDoc = nlp(ideaText);
    const problemTopics = problemDoc.topics().out('array').map(t => t.toLowerCase());
    const ideaTopics = ideaDoc.topics().out('array').map(t => t.toLowerCase());
    const topicOverlap = problemTopics.filter(t => ideaTopics.includes(t)).length;

    // Noun overlap
    const problemNouns = problemDoc.nouns().out('array').map(n => n.toLowerCase());
    const ideaNouns = ideaDoc.nouns().out('array').map(n => n.toLowerCase());
    const nounOverlap = problemNouns.filter(n => ideaNouns.includes(n)).length;

    // Combined relevance score
    let relevanceScore = Math.round(
      (termOverlap * 50) +
      (topicOverlap > 0 ? 25 : 0) +
      (nounOverlap > 0 ? 25 : 0)
    );
    relevanceScore = Math.min(100, Math.max(0, relevanceScore));

    return {
      isRelevant: relevanceScore > 15,
      relevanceScore,
      commonTerms: commonTerms.slice(0, 5)
    };
  }

  // ─── 7. Duplicate / Near-Duplicate Detection ─────────────────────────────

  /**
   * Check if an idea is a near-duplicate of any existing idea on the same post.
   * Uses Jaro-Winkler distance for fuzzy string matching.
   */
  static checkDuplicate(ideaText, existingIdeas = []) {
    if (existingIdeas.length === 0) {
      return { isDuplicate: false, similarityScore: 0, duplicateOf: null };
    }

    const normalizedNew = ideaText.toLowerCase().trim();
    let maxSimilarity = 0;
    let duplicateOf = null;

    for (const existing of existingIdeas) {
      const existingText = (existing.idea || existing).toLowerCase().trim();

      // Jaro-Winkler similarity (0 to 1, where 1 = identical)
      const similarity = JaroWinklerDistance(normalizedNew, existingText);

      if (similarity > maxSimilarity) {
        maxSimilarity = similarity;
        duplicateOf = existing._id || null;
      }
    }

    return {
      isDuplicate: maxSimilarity >= 0.85,
      similarityScore: Math.round(maxSimilarity * 100),
      duplicateOf
    };
  }

  // ─── 8. Normalize Text ────────────────────────────────────────────────────

  static normalizeText(text) {
    return text
      .replace(/\s+/g, ' ')
      .replace(/([!?.]){3,}/g, '$1$1')
      .replace(/[\r\n]+/g, ' ')
      .trim();
  }

  // ─── 9. Extract Topics ───────────────────────────────────────────────────

  static extractTopics(text) {
    const doc = nlp(text);
    return {
      nouns: doc.nouns().out('array').slice(0, 5),
      verbs: doc.verbs().out('array').slice(0, 5),
      adjectives: doc.adjectives().out('array').slice(0, 3),
      organizations: doc.organizations().out('array'),
      places: doc.places().out('array'),
    };
  }

  // ─── 10. Weighted Composite Scoring ───────────────────────────────────────

  /**
   * Calculate a composite quality score from individual category scores.
   *
   * Weights:
   *   meaningfulness  30%
   *   profanity_clean 20%
   *   relevance       20%
   *   quality         15%
   *   originality     15%
   *
   * Any single category at 0 causes automatic rejection.
   */
  static calculateCompositeScore({ meaningfulnessScore, profanityScore, relevanceScore, qualityScore, originalityScore, hasDescription, wordCount }) {
    const weights = {
      meaningfulness: 0.30,
      profanity: 0.15,
      relevance: 0.25,
      quality: 0.15,
      originality: 0.15
    };

    const scores = {
      meaningfulness: meaningfulnessScore,
      profanity: profanityScore,
      relevance: relevanceScore, // Always 0-100
      quality: qualityScore,
      originality: originalityScore
    };

    // Auto-reject if critical categories are near zero
    if (meaningfulnessScore < 20 || profanityScore < 30) {
      return { compositeScore: 0, tier: 'rejected', breakdown: scores };
    }

    // Heavy penalty for completely irrelevant content if a description was provided
    let adjustedRelevance = relevanceScore;
    if (hasDescription && relevanceScore < 10) {
      adjustedRelevance = 0;
    }

    let compositeScore = Math.round(
      meaningfulnessScore * weights.meaningfulness +
      profanityScore * weights.profanity +
      adjustedRelevance * weights.relevance +
      qualityScore * weights.quality +
      originalityScore * weights.originality
    );

    // If description provided and relevance is extremely low, cap the score
    // Allow short polite comments (like greetings) if they have high meaningfulness/quality
    const isShortButValid = wordCount < 5 && meaningfulnessScore >= 40;
    if (hasDescription && relevanceScore < 10 && !isShortButValid) {
      compositeScore = Math.min(39, compositeScore);
    }

    let tier = 'low';
    if (compositeScore >= 75) tier = 'high';
    else if (compositeScore >= 50) tier = 'medium';
    else if (compositeScore < 40) tier = 'rejected';

    return { compositeScore, tier, breakdown: scores };
  }

  // ─── Legacy synchronous method (kept for backward compatibility) ──────────

  static moderateContent(text) {
    if (!text || typeof text !== 'string') {
      return { isValid: false, cleanedText: '', issues: ['Empty or invalid text'] };
    }

    const issues = [];
    let cleanedText = text.trim();

    const meaningfulnessCheck = this.checkMeaningfulness(cleanedText);
    if (!meaningfulnessCheck.isMeaningful) {
      issues.push('Comment is not meaningful or appears to be gibberish');
      issues.push(...meaningfulnessCheck.reasons);
      return {
        isValid: false,
        cleanedText,
        issues,
        mlScore: meaningfulnessCheck.score,
        mlReasons: meaningfulnessCheck.reasons
      };
    }

    const profanityCheck = this.checkProfanity(cleanedText);
    if (!profanityCheck.isClean) {
      issues.push('Contains inappropriate language');
      cleanedText = profanityCheck.cleanedText;
    }

    const spamCheck = this.checkSpam(cleanedText);
    if (spamCheck.isSpam) {
      issues.push('Contains spam-like content');
      return { isValid: false, cleanedText, issues };
    }

    const qualityCheck = this.checkQuality(cleanedText);
    if (!qualityCheck.isQualityContent) {
      issues.push(qualityCheck.reason);
    }

    cleanedText = this.normalizeText(cleanedText);
    const isValid = !spamCheck.isSpam && qualityCheck.isQualityContent;

    return {
      isValid,
      cleanedText,
      issues,
      score: qualityCheck.qualityScore || 50,
      mlScore: meaningfulnessCheck.score
    };
  }

  // ═════════════════════════════════════════════════════════════════════════════
  //  ENHANCED ASYNC PIPELINE  v2.0
  //  moderateAndCorrect(text, postDescription?, existingIdeas?)
  // ═════════════════════════════════════════════════════════════════════════════

  /**
   * Full moderation pipeline:
   *   1. Meaningfulness (entropy + n-gram + dictionary + NLP)
   *   2. Toxicity & harassment
   *   3. Spam detection
   *   4. Quality analysis
   *   5. Grammar & spelling correction (LanguageTool API)
   *   6. Profanity filter
   *   7. Contextual relevance (if postDescription provided)
   *   8. Duplicate detection (if existingIdeas provided)
   *   9. Composite weighted scoring
   *
   * @param {string} text – raw user input
   * @param {string} [postDescription] – the post description for relevance scoring
   * @param {Array}  [existingIdeas]   – existing ideas on the same post for duplicate detection
   * @returns {Promise<Object>}
   */
  static async moderateAndCorrect(text, postDescription = '', existingIdeas = []) {
    if (!text || typeof text !== 'string') {
      return {
        isValid: false,
        originalText: '',
        correctedText: '',
        issues: ['Empty or invalid text'],
        grammarCorrections: [],
        moderationCategory: 'invalid',
        relevanceScore: 0,
        isDuplicate: false,
        qualityTier: 'rejected'
      };
    }

    const issues = [];
    let processedText = text.trim();
    const originalText = processedText;

    // ──── Step 1: Meaningfulness ──────────────────────────────────────────
    const meaningfulnessCheck = this.checkMeaningfulness(processedText);
    console.log(`  🧠 Meaningfulness: score=${meaningfulnessCheck.score}, pass=${meaningfulnessCheck.isMeaningful}`);

    if (!meaningfulnessCheck.isMeaningful) {
      issues.push('Comment is not meaningful or appears to be gibberish');
      issues.push(...meaningfulnessCheck.reasons);
      return {
        isValid: false,
        originalText,
        correctedText: processedText,
        issues,
        mlScore: meaningfulnessCheck.score,
        grammarCorrections: [],
        moderationCategory: 'gibberish',
        relevanceScore: 0,
        isDuplicate: false,
        qualityTier: 'rejected'
      };
    }

    // ──── Step 1.5: External Grammar Validation (Strict Gibberish Check) ───
    const grammarResult = await correctGrammar(processedText);
    if (grammarResult.errorRatio > 0.5 && processedText.length > 5) {
       console.log(`  🛑 External API Reject: Error Ratio ${grammarResult.errorRatio.toFixed(2)}`);
       return {
         isValid: false,
         originalText,
         correctedText: processedText,
         issues: ['Content consists mostly of unrecognized words (Possible gibberish)'],
         mlScore: meaningfulnessCheck.score,
         grammarCorrections: grammarResult.corrections,
         moderationCategory: 'gibberish',
         relevanceScore: 0,
         isDuplicate: false,
         qualityTier: 'rejected'
       };
    }

    // ──── Step 2: Perspective API Moderation (Priority) ──────────────────
    const perspectiveResult = await this.checkPerspectiveToxicity(processedText);
    
    if (!perspectiveResult.error) {
      console.log(`  👁️ Perspective API: score=${perspectiveResult.score.toFixed(4)}, toxic=${perspectiveResult.isToxic}`);
      
      if (perspectiveResult.isToxic) {
        issues.push(`Content flagged by Perspective AI moderation (score: ${perspectiveResult.score.toFixed(2)})`);
        return {
          isValid: false,
          originalText,
          correctedText: processedText,
          issues,
          mlScore: meaningfulnessCheck.score,
          perspectiveScore: perspectiveResult.score,
          grammarCorrections: [],
          moderationCategory: 'unparliamentary',
          relevanceScore: 0,
          isDuplicate: false,
          qualityTier: 'rejected'
        };
      }
    } else {
      // Fallback: Local NLP Classification (Kaggle Dataset)
      const nlpCheck = this.classifyNLP(processedText);
      console.log(`  🤖 Local NLP Classifier (Fallback): label=${nlpCheck.label}, confidence=${nlpCheck.confidence.toFixed(4)}`);

      const unparliamentaryCategories = ['toxic', 'severe_toxic', 'obscene', 'threat', 'insult', 'identity_hate'];
      // Increase threshold in fallback mode to reduce false positives
      if (unparliamentaryCategories.includes(nlpCheck.label) && nlpCheck.confidence > 0.8) {
        issues.push(`Content flagged as [${nlpCheck.label}] by local ML moderation (confidence: ${nlpCheck.confidence.toFixed(2)})`);
        return {
          isValid: false,
          originalText,
          correctedText: processedText,
          issues,
          mlScore: meaningfulnessCheck.score,
          nlpClass: nlpCheck.label,
          grammarCorrections: [],
          moderationCategory: 'unparliamentary',
          relevanceScore: 0,
          isDuplicate: false,
          qualityTier: 'rejected'
        };
      }
    }

    // ──── Step 3: Toxicity (Pattern Match) ───────────────────────────────
    const toxicityCheck = this.checkToxicity(processedText);
    console.log(`  ☠️ Toxicity: score=${toxicityCheck.toxicityScore}, toxic=${toxicityCheck.isToxic}`);

    if (toxicityCheck.isToxic) {
      issues.push(...toxicityCheck.issues);
      return {
        isValid: false,
        originalText,
        correctedText: processedText,
        issues,
        mlScore: meaningfulnessCheck.score,
        grammarCorrections: [],
        moderationCategory: 'toxicity',
        relevanceScore: 0,
        isDuplicate: false,
        qualityTier: 'rejected'
      };
    }

    // ──── Step 3: Spam ──────────────────────────────────────────────────
    const spamCheck = this.checkSpam(processedText);
    console.log(`  📧 Spam: score=${spamCheck.spamScore}, spam=${spamCheck.isSpam}`);

    if (spamCheck.isSpam) {
      issues.push('Contains spam-like content');
      return {
        isValid: false,
        originalText,
        correctedText: processedText,
        issues,
        grammarCorrections: [],
        moderationCategory: 'spam',
        relevanceScore: 0,
        isDuplicate: false,
        qualityTier: 'rejected'
      };
    }

    // ──── Step 4: Quality ───────────────────────────────────────────────
    const qualityCheck = this.checkQuality(processedText);
    console.log(`  📊 Quality: score=${qualityCheck.qualityScore}, pass=${qualityCheck.isQualityContent}`);

    if (!qualityCheck.isQualityContent) {
      issues.push(qualityCheck.reason);
      return {
        isValid: false,
        originalText,
        correctedText: processedText,
        issues,
        grammarCorrections: [],
        moderationCategory: 'low_quality',
        relevanceScore: 0,
        isDuplicate: false,
        qualityTier: 'rejected'
      };
    }

    // ──── Step 5: Grammar + Spelling Correction ─────────────────────────
    // Re-using results from Step 1.5
    processedText = grammarResult.corrected;

    // ──── Step 6: Profanity Filter ──────────────────────────────────────
    const profanityCheck = this.checkProfanity(processedText);
    let profanityScore = 100;
    if (!profanityCheck.isClean) {
      issues.push('Contains inappropriate language (filtered)');
      processedText = profanityCheck.cleanedText;
      profanityScore = 30; // penalized but not rejected
    }

    // ──── Step 7: Contextual Relevance ──────────────────────────────────
    const relevanceCheck = this.checkRelevance(processedText, postDescription);
    console.log(`  🎯 Relevance: score=${relevanceCheck.relevanceScore}, relevant=${relevanceCheck.isRelevant}`);

    // ──── Step 8: Duplicate Detection ───────────────────────────────────
    const duplicateCheck = this.checkDuplicate(processedText, existingIdeas);
    console.log(`  🔄 Duplicate: similarity=${duplicateCheck.similarityScore}%, dup=${duplicateCheck.isDuplicate}`);

    const originalityScore = duplicateCheck.isDuplicate ? 10 : 100;
    if (duplicateCheck.isDuplicate) {
      issues.push('Very similar idea already exists on this post');
    }

    // ──── Step 9: Final Normalization ───────────────────────────────────
    processedText = this.normalizeText(processedText);

    // ──── Step 10: Composite Scoring ────────────────────────────────────
    const composite = this.calculateCompositeScore({
      meaningfulnessScore: meaningfulnessCheck.score,
      profanityScore,
      relevanceScore: relevanceCheck.relevanceScore,
      qualityScore: qualityCheck.qualityScore || 50,
      originalityScore,
      hasDescription: !!postDescription,
      wordCount: text.trim().split(/\s+/).length
    });
    console.log(`  🏆 Composite: score=${composite.compositeScore}, tier=${composite.tier}`);

    const isValid = composite.compositeScore >= 40 && !duplicateCheck.isDuplicate;

    // Determine primary moderation category
    let moderationCategory = 'approved';
    if (!isValid) {
      if (duplicateCheck.isDuplicate) moderationCategory = 'duplicate';
      else if (relevanceCheck.relevanceScore < 15 && !!postDescription) moderationCategory = 'low_relevance';
      else if (composite.compositeScore < 40) moderationCategory = 'low_quality';
    }

    return {
      isValid,
      originalText,
      correctedText: processedText,
      issues,
      score: composite.compositeScore,
      mlScore: meaningfulnessCheck.score,
      grammarCorrections: grammarResult.corrections,
      moderationCategory,
      relevanceScore: relevanceCheck.relevanceScore,
      isDuplicate: duplicateCheck.isDuplicate,
      qualityTier: composite.tier,
      breakdown: composite.breakdown
    };
  }
}

module.exports = ContentModerationService;
