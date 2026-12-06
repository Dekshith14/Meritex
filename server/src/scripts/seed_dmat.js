import dotenv from 'dotenv';
dotenv.config();
import pool from '../config/database.js';

async function seedDMAT() {
  const client = await pool.connect();
  try {
    console.log('Seeding dMAT Domains and Sample Questions...');

    // 1. Ensure Domains exist
    const domains = [
      { name: 'dMAT Latin Squares', slug: 'dmat_latin_squares' },
      { name: 'dMAT Figure Sequences', slug: 'dmat_figure_sequences' },
      { name: 'dMAT Mathematical Equations', slug: 'dmat_mathematical_equations' }
    ];

    const domainMap = {};
    for (const d of domains) {
      let res = await client.query('SELECT id, slug FROM domains WHERE slug = $1', [d.slug]);
      if (res.rows.length === 0) {
        res = await client.query(
          'INSERT INTO domains (name, slug, is_active) VALUES ($1, $2, true) RETURNING id, slug',
          [d.name, d.slug]
        );
      }
      domainMap[d.slug] = res.rows[0].id;
    }

    // 2. Sample dMAT Questions
    const sampleQuestions = [
      // Latin Square 1
      {
        domain_id: domainMap['dmat_latin_squares'],
        domain: 'dmat_latin_squares',
        question_text: `In a 4x4 Latin Square, each letter (A, B, C, D) appears exactly once in every row and every column.\nDetermine which letter replaces the question mark (?).\n\n[LATIN_SQUARE: {"grid": [["A", "B", "C", "D"], ["C", "D", "A", "B"], ["B", "A", "D", "C"], ["D", "?", "B", "A"]], "targetRow": 3, "targetCol": 1, "letters": ["A", "B", "C", "D"]}]`,
        options: ['A', 'B', 'C', 'D'],
        correct_answer: 2, // 'C'
        difficulty: 'medium'
      },
      // Latin Square 2 (5x5)
      {
        domain_id: domainMap['dmat_latin_squares'],
        domain: 'dmat_latin_squares',
        question_text: `Each row and column in the 5x5 grid below must contain letters A, B, C, D, and E exactly once.\nIdentify the letter at the position marked with '?'.\n\n[LATIN_SQUARE: {"grid": [["A", "B", "C", "D", "E"], ["B", "C", "D", "E", "A"], ["C", "D", "E", "A", "B"], ["D", "E", "A", "B", "C"], ["E", "A", "?", "C", "D"]], "targetRow": 4, "targetCol": 2, "letters": ["A", "B", "C", "D", "E"]}]`,
        options: ['A', 'B', 'C', 'D'],
        correct_answer: 1, // 'B'
        difficulty: 'easy'
      },
      // Figure Sequence 1: Clockwise rotating square with moving dot
      {
        domain_id: domainMap['dmat_figure_sequences'],
        domain: 'dmat_figure_sequences',
        question_text: `Examine the sequence of figures below. The geometric components follow logical transformation rules (clockwise movement across corners and alternating fill).\nWhich figure logically continues the sequence as Step 5?\n\n[FIGURE_SEQUENCE: {"steps": [{"shapes": [{"type": "circle", "position": "top-left", "filled": true, "size": 2}, {"type": "diamond", "position": "center", "filled": false, "size": 2}]}, {"shapes": [{"type": "circle", "position": "top-right", "filled": false, "size": 2}, {"type": "diamond", "position": "center", "filled": true, "size": 2}]}, {"shapes": [{"type": "circle", "position": "bottom-right", "filled": true, "size": 2}, {"type": "diamond", "position": "center", "filled": false, "size": 2}]}, {"shapes": [{"type": "circle", "position": "bottom-left", "filled": false, "size": 2}, {"type": "diamond", "position": "center", "filled": true, "size": 2}]}]}]`,
        options: [
          `[FIGURE: {"shapes": [{"type": "circle", "position": "top-left", "filled": true, "size": 2}, {"type": "diamond", "position": "center", "filled": false, "size": 2}]}] Option A`,
          `[FIGURE: {"shapes": [{"type": "circle", "position": "top-left", "filled": false, "size": 2}, {"type": "diamond", "position": "center", "filled": true, "size": 2}]}] Option B`,
          `[FIGURE: {"shapes": [{"type": "circle", "position": "top-right", "filled": true, "size": 2}, {"type": "diamond", "position": "center", "filled": false, "size": 2}]}] Option C`,
          `[FIGURE: {"shapes": [{"type": "circle", "position": "center", "filled": true, "size": 2}, {"type": "diamond", "position": "bottom-left", "filled": false, "size": 2}]}] Option D`
        ],
        correct_answer: 0, // Option A
        difficulty: 'medium'
      },
      // Mathematical Equations 1
      {
        domain_id: domainMap['dmat_mathematical_equations'],
        domain: 'dmat_mathematical_equations',
        question_text: `In a mental calculation task without paper or calculator:\nGiven: \n(1) 3x + 2y = 26\n(2) 2x + 4y = 28\n\nFind the value of (x + y).`,
        options: ['7', '8', '9', '10'],
        correct_answer: 2, // 9 (x=6, y=4 -> 6+4=10? wait: (1)*2: 6x+4y=52; (1)*2 - (2): 4x=24 => x=6. 3(6)+2y=26 => 2y=8 => y=4. x+y=10. Index 3)
        difficulty: 'medium'
      }
    ];

    // Correcting correct answer for math equation:
    sampleQuestions[3].correct_answer = 3; // '10'

    // Fetch first user
    const userRes = await client.query('SELECT id, organization_id FROM users LIMIT 1');
    const recruiterId = userRes.rows[0]?.id;
    const orgId = userRes.rows[0]?.organization_id;

    for (const q of sampleQuestions) {
      await client.query(
        `INSERT INTO questions (domain_id, domain, question_text, options, correct_answer, difficulty, recruiter_id, organization_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [q.domain_id, q.domain, q.question_text, JSON.stringify(q.options), q.correct_answer, q.difficulty, recruiterId, orgId]
      );
    }

    console.log('Successfully seeded dMAT questions and domains!');
  } catch (err) {
    console.error('Error seeding dMAT questions:', err);
  } finally {
    client.release();
    process.exit(0);
  }
}

seedDMAT();
