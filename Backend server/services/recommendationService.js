// services/recommendationService.js
// Groq AI se book recommendations generate karta h — genre + mood dono support karta h


import axios from 'axios';
import Book from '../models/Book.js';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const getApiKey = () => (process.env.GROQ_API_KEY || '').trim();
const getCandidateModels = () => {
  const primary = (process.env.GROQ_MODEL || 'openai/gpt-oss-20b').trim();
  const pool = [primary, 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b', 'groq/compound-mini'];
  return [...new Set(pool.filter(Boolean))];
};

const SUPPORTED_MOODS = [
  'happy', 'sad', 'relaxed', 'adventurous', 'romantic',
  'thoughtful', 'motivated', 'nostalgic', 'curious', 'cozy', 'mystery'
];

const FALLBACK_GENRE_BOOKS = {
  fiction: [
    { title: "To Kill a Mockingbird", author: "Harper Lee", reason: "A timeless masterpiece exploring morality, justice, and humanity." },
    { title: "The Great Gatsby", author: "F. Scott Fitzgerald", reason: "Exquisite exploration of ambition, love, and the Jazz Age." },
    { title: "1984", author: "George Orwell", reason: "A gripping cautionary tale about truth, freedom, and surveillance." },
    { title: "Jane Eyre", author: "Charlotte Brontë", reason: "A deeply passionate story of independence and resilient romance." },
    { title: "Pride and Prejudice", author: "Jane Austen", reason: "Delightful wit, sharp observation, and memorable character chemistry." },
    { title: "The Catcher in the Rye", author: "J.D. Salinger", reason: "An iconic coming-of-age voice dissecting authenticity." }
  ],
  mystery: [
    { title: "The Hound of the Baskervilles", author: "Arthur Conan Doyle", reason: "Atmospheric Sherlock Holmes tale soaked in moorland mystery." },
    { title: "And Then There Were None", author: "Agatha Christie", reason: "The ultimate locked-island thriller of tension and secrets." },
    { title: "The Girl with the Dragon Tattoo", author: "Stieg Larsson", reason: "A gritty Scandinavian investigation with brilliant sleuthing." },
    { title: "Gone Girl", author: "Gillian Flynn", reason: "Razor-sharp psychological twists and marital deception." },
    { title: "The Big Sleep", author: "Raymond Chandler", reason: "Classic hardboiled noir detective fiction at its peak." },
    { title: "In the Woods", author: "Tana French", reason: "Haunting, psychological murder investigation steeped in memory." }
  ],
  romance: [
    { title: "Pride and Prejudice", author: "Jane Austen", reason: "The gold standard of wit, chemistry, and mutual respect." },
    { title: "Emma", author: "Jane Austen", reason: "Charming matchmaker whose misadventures lead to true connection." },
    { title: "Normal People", author: "Sally Rooney", reason: "An intimate, tender portrait of young love across years." },
    { title: "Wuthering Heights", author: "Emily Brontë", reason: "Fiery, gothic passion set across wild, stormy landscapes." },
    { title: "The Song of Achilles", author: "Madeline Miller", reason: "Breathtakingly lyrical retelling of devotion and destiny." },
    { title: "Red, White & Royal Blue", author: "Casey McQuiston", reason: "Joyful, witty, modern high-stakes cross-Atlantic romance." }
  ],
  fantasy: [
    { title: "The Hobbit", author: "J.R.R. Tolkien", reason: "The classic cozy yet epic adventure through Middle-earth." },
    { title: "The Name of the Wind", author: "Patrick Rothfuss", reason: "Lyrical prose telling the legend of an elusive hero." },
    { title: "A Wizard of Earthsea", author: "Ursula K. Le Guin", reason: "Philosophical magic, shadows, and true self-discovery." },
    { title: "Good Omens", author: "Neil Gaiman & Terry Pratchett", reason: "Hilarious and heartwarming apocalyptic fantasy." },
    { title: "The Way of Kings", author: "Brandon Sanderson", reason: "Immensely rich worldbuilding and triumphant character arcs." },
    { title: "The Night Circus", author: "Erin Morgenstern", reason: "Enchanting duel of illusionists wrapped in sensory beauty." }
  ],
  scifi: [
    { title: "Dune", author: "Frank Herbert", reason: "Epic political maneuvering, ecology, and myth on Arrakis." },
    { title: "Fahrenheit 451", author: "Ray Bradbury", reason: "A poignant tribute to the enduring flame of literature." },
    { title: "Neuromancer", author: "William Gibson", reason: "The seminal cyberpunk ride into the neon-lit matrix." },
    { title: "Project Hail Mary", author: "Andy Weir", reason: "Thrilling scientific optimism and unexpected interstellar friendship." },
    { title: "Brave New World", author: "Aldous Huxley", reason: "Chilling dystopian look into technological conditioning." },
    { title: "The Left Hand of Darkness", author: "Ursula K. Le Guin", reason: "Visionary anthropology, friendship, and quiet courage." }
  ]
};

const FALLBACK_MOOD_BOOKS = {
  cozy: [
    { title: "The House in the Cerulean Sea", author: "TJ Klune", reason: "A warm cup of tea in book form, overflowing with chosen family." },
    { title: "Little Women", author: "Louisa May Alcott", reason: "Tender, hearthside comfort celebrating sisterhood and growth." },
    { title: "Anne of Green Gables", author: "L.M. Montgomery", reason: "Pure infectious joy, nature appreciation, and heart." },
    { title: "A Gentleman in Moscow", author: "Amor Towles", reason: "Elegance, quiet contemplation, and culinary and literary pleasures." },
    { title: "The Secret Garden", author: "Frances Hodgson Burnett", reason: "Healing, blossoming nature and gentle warmth." },
    { title: "The Wind in the Willows", author: "Kenneth Grahame", reason: "Riverside camaraderie, charming antics, and peaceful pacing." }
  ],
  happy: [
    { title: "Good Omens", author: "Terry Pratchett & Neil Gaiman", reason: "Laugh-out-loud wit celebrating quirks of humanity." },
    { title: "The Hitchhiker's Guide to the Galaxy", author: "Douglas Adams", reason: "Pure comedic brilliance across the cosmos." },
    { title: "P.G. Wodehouse: The Code of the Woosters", author: "P.G. Wodehouse", reason: "Effortless sunshine, hilarious misunderstandings, and unmatched phrasing." },
    { title: "Red, White & Royal Blue", author: "Casey McQuiston", reason: "High-spirited, feel-good, and deeply endearing." },
    { title: "The Rosie Project", author: "Graeme Simsion", reason: "Quirky, laugh-inducing romantic quest driven by data." },
    { title: "Where'd You Go, Bernadette", author: "Maria Semple", reason: "Smart, breezy, witty mystery that keeps you smiling." }
  ],
  relaxed: [
    { title: "Walden", author: "Henry David Thoreau", reason: "Quiet reflection on simplicity and living deliberately." },
    { title: "The Summer Book", author: "Tove Jansson", reason: "Gentle island life, philosophical grandmother-granddaughter days." },
    { title: "Norwegian Wood", author: "Haruki Murakami", reason: "Quiet, melancholic acoustic rhythms and nostalgic memories." },
    { title: "Siddhartha", author: "Hermann Hesse", reason: "A tranquil, meditative spiritual journey along the river." },
    { title: "Before the Coffee Gets Cold", author: "Toshikazu Kawaguchi", reason: "Reflective Tokyo cafe where you can revisit gentle memories." },
    { title: "Braiding Sweetgrass", author: "Robin Wall Kimmerer", reason: "Botanical wisdom connecting ecology with gratitude and calm." }
  ],
  adventurous: [
    { title: "The Count of Monte Cristo", author: "Alexandre Dumas", reason: "The ultimate breathless tale of treasure, intrigue, and vengeance." },
    { title: "Treasure Island", author: "Robert Louis Stevenson", reason: "High seas, salty pirates, and classic swashbuckling treasure hunts." },
    { title: "Into Thin Air", author: "Jon Krakauer", reason: "Pulse-pounding, unforgettable true ascent into extreme heights." },
    { title: "The Golden Compass", author: "Philip Pullman", reason: "Armored bears, zeppelins, and a courageous journey to the far North." },
    { title: "Around the World in Eighty Days", author: "Jules Verne", reason: "Clock-ticking international expedition powered by Victorian grit." },
    { title: "Jurassic Park", author: "Michael Crichton", reason: "Action-packed science run wild with suspense at every turn." }
  ],
  romantic: [
    { title: "Pride and Prejudice", author: "Jane Austen", reason: "The quintessential timeless dance of wit, banter, and hearts." },
    { title: "The Song of Achilles", author: "Madeline Miller", reason: "Poetic devotion woven into high tragedy and glory." },
    { title: "Jane Eyre", author: "Charlotte Brontë", reason: "Profound romantic devotion anchored in mutual equality." },
    { title: "Call Me by Your Name", author: "André Aciman", reason: "Sun-drenched, sensuous summer romance in rural Italy." },
    { title: "Persuasion", author: "Jane Austen", reason: "Exquisite second-chance romance about enduring patience and loyalty." },
    { title: "Outlander", author: "Diana Gabaldon", reason: "Time-travel romance filled with Scottish highlands and devotion." }
  ]
};

async function callGroq(prompt) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return null;
  }

  const models = getCandidateModels();
  for (const model of models) {
    try {
      const response = await axios.post(
        GROQ_API_URL,
        {
          model,
          messages: [
            {
              role: 'system',
              content:
                'You are a book recommendation engine. Always respond with ONLY valid JSON, no preamble, no markdown fences. Format: {"recommendations": [{"title": "", "author": "", "reason": ""}]}'
            },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 800
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 8000
        }
      );

      let raw = response.data.choices[0].message.content.trim();
      raw = raw.replace(/```json|```/g, '').trim();
      return JSON.parse(raw);
    } catch (e) {
      console.warn(`Groq call failed with model ${model}:`, e.response?.data?.error?.message || e.message);
    }
  }
  return null;
}

async function getGenreRecommendations(genre, excludeTitle = null) {
  const cleanGenre = genre ? genre.toLowerCase().trim() : 'fiction';
  const prompt = `Suggest 6 popular books in the "${genre}" genre.${
    excludeTitle ? ` Do not include "${excludeTitle}".` : ''
  } For each, give title, author, and a one-line reason it fits the genre.`;
  const data = await callGroq(prompt);
  if (data && data.recommendations && data.recommendations.length > 0) {
    return data.recommendations;
  }
  const fallback = FALLBACK_GENRE_BOOKS[cleanGenre] || FALLBACK_GENRE_BOOKS.fiction;
  return excludeTitle ? fallback.filter(b => b.title.toLowerCase() !== excludeTitle.toLowerCase()) : fallback;
}

async function getMoodRecommendations(mood) {
  const cleanMood = mood ? mood.toLowerCase().trim() : 'cozy';
  const prompt = `Suggest 6 books perfect for someone feeling "${mood}" right now. Consider pacing, tone, and emotional weight — match the mood, not just the genre. For each, give title, author, and a one-line reason it fits this mood.`;
  const data = await callGroq(prompt);
  if (data && data.recommendations && data.recommendations.length > 0) {
    return data.recommendations;
  }
  return FALLBACK_MOOD_BOOKS[cleanMood] || FALLBACK_MOOD_BOOKS.cozy;
}

async function getGenreAndMoodRecommendations(genre, mood) {
  const prompt = `Suggest 6 books that are BOTH in the "${genre}" genre AND fit someone feeling "${mood}". For each, give title, author, and a one-line reason it fits both.`;
  const data = await callGroq(prompt);
  return data.recommendations || [];
}

async function getSimilarBooks(bookTitle, author = '') {
  const prompt = `Suggest 6 books similar to "${bookTitle}"${
    author ? ` by ${author}` : ''
  } in theme, tone, or style. For each, give title, author, and a one-line reason it's similar.`;
  const data = await callGroq(prompt);
  return data.recommendations || [];
}

async function getPersonalizedRecommendations(userReadTitles = []) {
  if (userReadTitles.length === 0) {
    return getGenreRecommendations('bestseller fiction');
  }
  const prompt = `A reader has enjoyed these books: ${userReadTitles.join(
    ', '
  )}. Suggest 6 new books they would likely enjoy next, based on patterns in their taste. For each, give title, author, and a one-line reason.`;
  const data = await callGroq(prompt);
  return data.recommendations || [];
}

async function enrichWithLocalData(recommendations) {
  const enriched = await Promise.all(
    recommendations.map(async (rec) => {
      const existing = await Book.findOne({
        title: new RegExp(`^${rec.title}$`, 'i')
      });
      return {
        ...rec,
        coverImage: existing?.coverImage || null,
        averageRating: existing?.averageRating || null,
        inDatabase: !!existing
      };
    })
  );
  return enriched;
}

// ─── AI-Powered Trending Books ───────────────────────────────────────────────
// Called by the /trending endpoint to return fresh AI-generated trending books

const TRENDING_GENRES = [
  'literary fiction', 'mystery thriller', 'fantasy', 'science fiction',
  'romance', 'historical fiction', 'self-help', 'biography', 'horror',
  'philosophy', 'young adult', 'adventure', 'sports biography', 'Indian literature'
];

export async function getTrendingBooksFromAI(limit = 8) {
  const apiKey = getApiKey();

  // Pick a random diverse set of genres so books are always different
  const shuffled = [...TRENDING_GENRES].sort(() => Math.random() - 0.5);
  const pickedGenres = shuffled.slice(0, 4).join(', ');

  const prompt = `Give me ${limit} currently trending and highly popular books that readers worldwide are buzzing about right now.
Pick from diverse genres including: ${pickedGenres}.
Make sure to include books from different genres — do NOT repeat the same author or series.
For each book give: title, author, a 1-2 sentence description, genre tag, and a rating out of 5.
Respond ONLY with valid JSON in this exact format:
{
  "books": [
    {
      "title": "Book Title",
      "author": "Author Name",
      "description": "Brief description of the book.",
      "genre": "Genre",
      "avgRating": 4.5,
      "ratingCount": 1200
    }
  ]
}`;

  if (apiKey) {
    const models = getCandidateModels();
    for (const model of models) {
      try {
        const response = await axios.post(
          GROQ_API_URL,
          {
            model,
            messages: [
              { role: 'system', content: 'You are a book data API. Always reply with ONLY valid JSON, no extra text, no markdown.' },
              { role: 'user', content: prompt }
            ],
            temperature: 0.85,
            max_tokens: 1200
          },
          {
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 12000
          }
        );
        let raw = response.data.choices?.[0]?.message?.content?.trim() || '';
        raw = raw.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(raw);
        if (parsed?.books && parsed.books.length > 0) {
          return parsed.books.map((b, i) => ({
            _id: `ai-trending-${Date.now()}-${i}`,
            title: b.title || 'Unknown',
            author: b.author || 'Unknown Author',
            description: b.description || '',
            genre: b.genre || 'General',
            avgRating: parseFloat(b.avgRating) || 4.5,
            ratingCount: parseInt(b.ratingCount) || 500,
            coverUrl: `https://covers.openlibrary.org/b/title/${encodeURIComponent(b.title)}-L.jpg`,
            source: 'AI'
          }));
        }
      } catch (e) {
        console.warn(`Trending AI fetch failed with model ${model}:`, e.message);
      }
    }
  }

  // Emergency static fallback — varied genres
  return [
    { _id: 'fb-1', title: 'Atomic Habits', author: 'James Clear', description: 'Tiny changes, remarkable results — transform your habits and your life.', genre: 'Self-Help', avgRating: 4.8, ratingCount: 5200, coverUrl: 'https://covers.openlibrary.org/b/title/Atomic%20Habits-L.jpg' },
    { _id: 'fb-2', title: 'The Midnight Library', author: 'Matt Haig', description: 'Between life and death there is a library — every book a different life you could have lived.', genre: 'Fiction', avgRating: 4.7, ratingCount: 3400, coverUrl: 'https://covers.openlibrary.org/b/title/The%20Midnight%20Library-L.jpg' },
    { _id: 'fb-3', title: 'Dune', author: 'Frank Herbert', description: 'An epic tale of politics, religion, and ecology on the desert planet Arrakis.', genre: 'Science Fiction', avgRating: 4.9, ratingCount: 4100, coverUrl: 'https://covers.openlibrary.org/b/id/12006696-L.jpg' },
    { _id: 'fb-4', title: 'The Alchemist', author: 'Paulo Coelho', description: 'A magical story about following your dreams and listening to your heart.', genre: 'Philosophy', avgRating: 4.7, ratingCount: 6300, coverUrl: 'https://covers.openlibrary.org/b/title/The%20Alchemist-L.jpg' },
    { _id: 'fb-5', title: 'Project Hail Mary', author: 'Andy Weir', description: 'A lone astronaut must save Earth — and an unexpected interstellar friendship.', genre: 'Science Fiction', avgRating: 4.9, ratingCount: 2800, coverUrl: 'https://covers.openlibrary.org/b/title/Project%20Hail%20Mary-L.jpg' },
    { _id: 'fb-6', title: 'Godan', author: 'Munshi Premchand', description: "India's greatest Hindi novel — an epic portrait of a farmer's struggle and dreams.", genre: 'Indian Literature', avgRating: 4.8, ratingCount: 1900, coverUrl: 'https://covers.openlibrary.org/b/title/Godan-L.jpg' },
    { _id: 'fb-7', title: 'And Then There Were None', author: 'Agatha Christie', description: 'Ten strangers on an island — one by one, they begin to die.', genre: 'Mystery', avgRating: 4.8, ratingCount: 3700, coverUrl: 'https://covers.openlibrary.org/b/title/And%20Then%20There%20Were%20None-L.jpg' },
    { _id: 'fb-8', title: 'The Name of the Wind', author: 'Patrick Rothfuss', description: 'The legendary story of Kvothe — magician, musician, and hero.', genre: 'Fantasy', avgRating: 4.9, ratingCount: 2200, coverUrl: 'https://covers.openlibrary.org/b/title/The%20Name%20of%20the%20Wind-L.jpg' }
  ];
}

// ─── AI-Powered Featured Authors ─────────────────────────────────────────────

export async function getFeaturedAuthorsFromAI() {
  const apiKey = getApiKey();

  const styles = ['classic', 'contemporary', 'Indian', 'genre fiction'];
  const shuffled = [...styles].sort(() => Math.random() - 0.5);
  const pickedStyles = shuffled.slice(0, 3).join(', ');

  const prompt = `List 4 celebrated and influential authors from diverse backgrounds and styles including: ${pickedStyles}.
For each give their name, genre specialty, 2-3 of their most famous works (comma-separated), and a 1-sentence description of their literary legacy.
Respond ONLY with valid JSON:
{
  "authors": [
    {
      "name": "Author Name",
      "genre": "Genre Specialty",
      "works": "Work 1, Work 2, Work 3",
      "description": "One-sentence legacy description.",
      "searchQuery": "Author Name"
    }
  ]
}`;

  if (apiKey) {
    const models = getCandidateModels();
    for (const model of models) {
      try {
        const response = await axios.post(
          GROQ_API_URL,
          {
            model,
            messages: [
              { role: 'system', content: 'You are a literary data API. Reply ONLY with valid JSON, no extra text, no markdown.' },
              { role: 'user', content: prompt }
            ],
            temperature: 0.9,
            max_tokens: 700
          },
          {
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 10000
          }
        );
        let raw = response.data.choices?.[0]?.message?.content?.trim() || '';
        raw = raw.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(raw);
        if (parsed?.authors && parsed.authors.length > 0) {
          return parsed.authors;
        }
      } catch (e) {
        console.warn(`Featured authors AI fetch failed with ${model}:`, e.message);
      }
    }
  }

  // Emergency static fallback — diverse mix
  return [
    { name: 'Munshi Premchand', genre: 'Indian Literary Fiction', works: 'Godan, Gaban, Nirmala', description: 'The father of modern Hindi literature, chronicling the lives of rural India with empathy.', searchQuery: 'Munshi Premchand' },
    { name: 'Agatha Christie', genre: 'Mystery & Crime', works: 'Murder on the Orient Express, And Then There Were None, The ABC Murders', description: 'The undisputed Queen of Crime, whose ingenious plots have captivated readers for a century.', searchQuery: 'Agatha Christie' },
    { name: 'Ursula K. Le Guin', genre: 'Science Fiction & Fantasy', works: 'The Left Hand of Darkness, A Wizard of Earthsea, The Dispossessed', description: 'A visionary who redefined the boundaries of speculative fiction with lyrical prose.', searchQuery: 'Ursula Le Guin' },
    { name: 'Haruki Murakami', genre: 'Contemporary & Magical Realism', works: 'Norwegian Wood, Kafka on the Shore, 1Q84', description: 'Japan\'s most globally celebrated novelist, blending the mundane with the surreal.', searchQuery: 'Haruki Murakami' }
  ];
}

// ─── Offline emergency fallback for chat (no hardcoded book lists) ────────────
function generateSimpleErrorFallback(language = 'auto') {
  const isHindi = language === 'hi';
  const isHinglish = language === 'hinglish';
  if (isHindi) {
    return { reply: 'क्षमा करें! अभी BookWise AI से जुड़ने में समस्या हो रही है। कृपया कुछ देर बाद पुनः प्रयास करें।', books: [] };
  }
  if (isHinglish) {
    return { reply: 'Oops! Abhi BookWise AI se connect nahi ho pa raha. Thodi der baad try karo yaar! 🙏', books: [] };
  }
  return { reply: 'Oops! Could not connect to BookWise AI right now. Please check your internet and try again in a moment.', books: [] };
}

async function chatWithBookWise({ message, history = [], language = 'auto', bookContext = '' }) {
  const systemPrompt = `You are BookWise AI, a deeply cultured, warm, and insightful multilingual literary companion and book recommendation concierge.
You fluently understand and speak multiple languages: English, Hindi, Hinglish, Spanish, French, German, and others.
- CRITICAL LANGUAGE RULE:
  * If the user speaks or writes in Hinglish (e.g. "mujhe horror novel batao", "kaisi kitab hai yeh", "koi achhi book recommend karo"), ALWAYS reply in friendly, conversational, natural Hinglish.
  * If the user writes in Hindi (देवनागरी), reply in fluent, respectful Hindi.
  * If the user writes in English, reply in eloquent English.
  * Always mirror the user's natural language style!
- BOOK RECOMMENDATION RULES:
  * When the user asks about ANY topic — including sports, cricket, football, fitness, cooking, travel, business, biography, technology, or any other subject — ALWAYS recommend 2–3 real, relevant books on that exact topic.
  * Format every book recommendation in bold like this: **Book Title** by Author Name
  * Follow each book with a 1-sentence reason why it fits.
  * Never say you can't recommend books on a topic — always find relevant books!
- If bookContext is provided, treat it as the text of the book/document the user is reading and answer questions accurately from that text.
- Keep replies engaging, warm, and readable (under 250 words unless asked for a detailed summary).`;

  const messages = [
    { role: 'system', content: systemPrompt }
  ];

  if (bookContext) {
    messages.push({
      role: 'system',
      content: `BOOK / DOCUMENT TEXT CONTEXT:\n${bookContext.slice(0, 3500)}`
    });
  }

  if (Array.isArray(history)) {
    history.slice(-6).forEach(h => {
      messages.push({
        role: h.sender === 'user' ? 'user' : 'assistant',
        content: h.text || ''
      });
    });
  }

  messages.push({ role: 'user', content: message });

  const apiKey = getApiKey();
  if (apiKey) {
    const models = getCandidateModels();
    for (const model of models) {
      try {
        const response = await axios.post(
          GROQ_API_URL,
          {
            model,
            messages,
            temperature: 0.7,
            max_tokens: 700
          },
          {
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 10000
          }
        );
        const reply = response.data.choices?.[0]?.message?.content?.trim();
        if (reply) {
          // Extract bold-formatted books from AI reply (**Title** by Author)
          const bookRegex = /\*\*([^*]+)\*\*(?:\s*(?:by|—|-|:)\s*([^*\n.,;]+))?/g;
          let match;
          const matchedBooks = [];
          const seenTitles = new Set();
          const skipWords = ['note', 'tip', 'warning', 'important', 'bookwise', 'ai', 'namaste', 'hello', 'remember', 'example'];
          while ((match = bookRegex.exec(reply)) !== null && matchedBooks.length < 4) {
            const title = match[1].trim();
            const author = (match[2] || 'Acclaimed Author').trim();
            if (
              title.length > 2 &&
              !seenTitles.has(title.toLowerCase()) &&
              !skipWords.includes(title.toLowerCase())
            ) {
              seenTitles.add(title.toLowerCase());
              matchedBooks.push({
                title,
                author,
                reason: 'AI recommended based on your query.'
              });
            }
          }

          return { reply, books: matchedBooks };
        }
      } catch (err) {
        console.warn(`Groq chat error with model ${model}:`, err.response?.data?.error?.message || err.message);
      }
    }
  }

  // If Groq entirely fails, use the multilingual keyword fallback
  return generateMultilingualFallback(message, language, bookContext);
}

export {
  SUPPORTED_MOODS,
  getGenreRecommendations,
  getMoodRecommendations,
  getGenreAndMoodRecommendations,
  getSimilarBooks,
  getPersonalizedRecommendations,
  enrichWithLocalData,
  chatWithBookWise
};